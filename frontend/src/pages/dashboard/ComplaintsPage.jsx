import { Plus, Search, Sparkles, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { api } from '../../api/client';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SystemSetupBanner } from '../../components/common/SystemSetupBanner';
import {
  COMPLAINT_STATUSES,
  DEPARTMENTS,
  LOCATIONS,
  SEVERITY_LEVELS,
} from '../../constants/options';

export function ComplaintsPage() {
  const { health } = useOutletContext();
  const [searchParams, setSearchParams] = useSearchParams();

  const query = searchParams.get('q') || '';
  const [department, setDepartment] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [severity, setSeverity] = useState('All');
  const [repeatOnly, setRepeatOnly] = useState(searchParams.get('repeat') === 'true');
  const [reloadTick, setReloadTick] = useState(0);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [selectedDetail, setSelectedDetail] = useState(null);
  const [analyzingId, setAnalyzingId] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newForm, setNewForm] = useState({
    title: '',
    department: DEPARTMENTS[0],
    location: LOCATIONS[0],
    severity: 'medium',
    description: '',
    auto_analyze: true,
  });
  const [creating, setCreating] = useState(false);

  const fetchComplaints = useCallback(() => {
    setLoading(true);
    setErrorMsg('');
    setReloadTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let active = true;
    api
      .listComplaints({
        q: query,
        department,
        status: statusFilter,
        severity,
        is_repeat: repeatOnly ? true : undefined,
      })
      .then((res) => {
        if (active) {
          setItems(res.items || []);
          setErrorMsg('');
        }
      })
      .catch((err) => {
        if (active) {
          setItems([]);
          if (err.code !== 'SUPABASE_NOT_CONFIGURED') {
            setErrorMsg(err.message);
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query, department, statusFilter, severity, repeatOnly, reloadTick]);

  async function openComplaint(id) {
    try {
      const detail = await api.getComplaint(id);
      setSelectedDetail(detail);
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleStatusChange(id, newStatus) {
    try {
      const res = await api.updateComplaint(id, { status: newStatus });
      setItems((prev) => prev.map((c) => (c.id === id ? res.complaint : c)));
      if (selectedDetail?.complaint?.id === id) {
        setSelectedDetail((prev) => ({ ...prev, complaint: res.complaint }));
      }
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleAnalyze(id) {
    setAnalyzingId(id);
    setErrorMsg('');
    try {
      const res = await api.analyzeComplaint(id);
      setItems((prev) => prev.map((c) => (c.id === id ? res.complaint : c)));
      await openComplaint(id);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setAnalyzingId(null);
    }
  }

  async function handleDelete(id) {
    try {
      await api.deleteComplaint(id);
      setItems((prev) => prev.filter((c) => c.id !== id));
      if (selectedDetail?.complaint?.id === id) {
        setSelectedDetail(null);
      }
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleCreateSubmit(e) {
    e.preventDefault();
    setCreating(true);
    setErrorMsg('');
    try {
      await api.createComplaint(newForm);
      setCreateOpen(false);
      setNewForm({
        title: '',
        department: DEPARTMENTS[0],
        location: LOCATIONS[0],
        severity: 'medium',
        description: '',
        auto_analyze: true,
      });
      await fetchComplaints();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <SystemSetupBanner health={health} />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-[#11131B] tracking-tight">
            Complaints
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Inspect incoming grievances, run Gemini triage, and track repeat flags.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="h-10 px-4 rounded-lg bg-[#11131B] text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-[#232738] transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Complaint
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E5E7EB] rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        <div className="lg:col-span-4 relative">
          <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              const next = new URLSearchParams(searchParams);
              if (e.target.value) {
                next.set('q', e.target.value);
              } else {
                next.delete('q');
              }
              setSearchParams(next, { replace: true });
            }}
            placeholder="Filter by ID, keyword, or location..."
            className="w-full h-9 pl-9 pr-3 rounded-md border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#5252D4]"
          />
        </div>

        <div className="lg:col-span-3">
          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="w-full h-9 px-3 rounded-md border border-[#E5E7EB] text-xs font-medium text-[#11131B] bg-white focus:outline-none focus:border-[#5252D4]"
          >
            <option value="All">All Departments</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full h-9 px-3 rounded-md border border-[#E5E7EB] text-xs font-medium text-[#11131B] bg-white focus:outline-none focus:border-[#5252D4]"
          >
            <option value="All">All Statuses</option>
            {COMPLAINT_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            className="w-full h-9 px-3 rounded-md border border-[#E5E7EB] text-xs font-medium text-[#11131B] bg-white focus:outline-none focus:border-[#5252D4]"
          >
            <option value="All">All Severities</option>
            {SEVERITY_LEVELS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <label className="lg:col-span-1 flex items-center gap-2 text-xs font-medium text-[#374151] cursor-pointer">
          <input
            type="checkbox"
            checked={repeatOnly}
            onChange={(e) => setRepeatOnly(e.target.checked)}
            className="rounded border-[#D1D5DB] text-[#5252D4]"
          />
          <span>Repeat</span>
        </label>
      </div>

      {errorMsg && (
        <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm rounded-lg px-4 py-3">
          {errorMsg}
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="bg-white border border-[#E5E7EB] rounded-lg p-10 text-center text-sm text-[#64748B]">
          Loading grievances...
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title="No grievances match this view"
          description="Try clearing your filters, submit a new complaint, or seed sample grievance records in Settings."
          action={
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="px-4 py-2 rounded-lg bg-[#11131B] text-white text-xs font-medium"
            >
              Add First Complaint
            </button>
          }
        />
      ) : (
        <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#FAFAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="py-3 px-4">Reference</th>
                  <th className="py-3 px-4">Issue</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Pattern</th>
                  <th className="py-3 px-4 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAECEF] text-sm">
                {items.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => openComplaint(item.id)}
                    className="hover:bg-[#F6F7FA] cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#5252D4] whitespace-nowrap">
                      {item.tracking_code}
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="font-medium text-[#11131B] truncate">{item.title}</div>
                      {item.ai_category && (
                        <div className="text-[11px] text-[#64748B]">{item.ai_category}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-[#374151] whitespace-nowrap">
                      {item.department}
                    </td>
                    <td className="py-3.5 px-4 text-[#64748B] whitespace-nowrap">
                      {item.location}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge value={item.severity} />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge value={item.status} />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {item.is_repeat ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#E8E8FC] text-[#4341C4] text-xs font-medium tabular-nums">
                          Repeat{item.similarity_score ? ` · ${Math.round(item.similarity_score)}%` : ''}
                        </span>
                      ) : (
                        <span className="text-xs text-[#94A3B8]">Single</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right text-xs text-[#64748B] tabular-nums whitespace-nowrap">
                      {new Date(item.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detail Slide-Over Drawer */}
      {selectedDetail?.complaint && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/25">
          <div className="bg-white w-full max-w-xl h-full overflow-y-auto border-l border-[#E5E7EB] p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4">
              <div>
                <div className="text-xs font-mono font-semibold text-[#5252D4]">
                  {selectedDetail.complaint.tracking_code}
                </div>
                <h2 className="text-xl font-bold text-[#11131B] mt-1">
                  {selectedDetail.complaint.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                className="p-1.5 rounded-md text-[#64748B] hover:bg-[#F6F7FA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs bg-[#F6F7FA] border border-[#E5E7EB] rounded-lg p-4">
              <div>
                <span className="text-[#64748B] block">Department</span>
                <span className="font-semibold text-[#11131B] mt-0.5 block">
                  {selectedDetail.complaint.department}
                </span>
              </div>
              <div>
                <span className="text-[#64748B] block">Location</span>
                <span className="font-semibold text-[#11131B] mt-0.5 block">
                  {selectedDetail.complaint.location}
                </span>
              </div>
              <div>
                <span className="text-[#64748B] block mb-1">Update Status</span>
                <select
                  value={selectedDetail.complaint.status}
                  onChange={(e) =>
                    handleStatusChange(selectedDetail.complaint.id, e.target.value)
                  }
                  className="h-8 px-2 rounded border border-[#E5E7EB] bg-white text-xs font-medium text-[#11131B]"
                >
                  {COMPLAINT_STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <span className="text-[#64748B] block mb-1">Severity</span>
                <StatusBadge value={selectedDetail.complaint.severity} />
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2">
                Full Description
              </h3>
              <p className="text-sm text-[#374151] leading-relaxed">
                {selectedDetail.complaint.description}
              </p>
            </div>

            {/* Gemini AI Triage Box */}
            <div className="border border-[#E5E7EB] rounded-lg p-5 space-y-3 bg-[#FAFAFC]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#5252D4]">
                  <Sparkles className="w-4 h-4" />
                  <span>Gemini AI Root-Cause Triage</span>
                </div>
                <button
                  type="button"
                  disabled={analyzingId === selectedDetail.complaint.id}
                  onClick={() => handleAnalyze(selectedDetail.complaint.id)}
                  className="px-3 py-1.5 rounded-md bg-[#11131B] text-white text-xs font-medium hover:bg-[#232738] disabled:opacity-60 cursor-pointer"
                >
                  {analyzingId === selectedDetail.complaint.id
                    ? 'Running Gemini...'
                    : selectedDetail.complaint.ai_summary
                      ? 'Re-run Triage'
                      : 'Analyze with Gemini'}
                </button>
              </div>

              {selectedDetail.complaint.ai_summary ? (
                <div className="space-y-2.5 text-sm">
                  <p className="text-[#11131B] leading-relaxed">
                    {selectedDetail.complaint.ai_summary}
                  </p>
                  {selectedDetail.complaint.ai_recommended_action && (
                    <div className="pt-2 border-t border-[#E5E7EB]">
                      <div className="text-xs font-semibold text-[#64748B]">
                        Recommended Action
                      </div>
                      <p className="text-xs text-[#374151] mt-1 leading-relaxed">
                        {selectedDetail.complaint.ai_recommended_action}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-[#64748B]">
                  No AI triage stored for this record yet. Click &ldquo;Analyze with Gemini&rdquo; to compute severity, systemic hypothesis, and repeat similarity.
                </p>
              )}
            </div>

            {selectedDetail.similar_complaints?.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2">
                  Linked Cluster Grievances
                </h3>
                <div className="space-y-2">
                  {selectedDetail.similar_complaints.map((sim) => (
                    <div
                      key={sim.id}
                      onClick={() => openComplaint(sim.id)}
                      className="p-3 rounded-md border border-[#E5E7EB] hover:bg-[#F6F7FA] cursor-pointer flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="truncate">
                        <span className="font-mono text-[#5252D4] font-semibold mr-2">
                          {sim.tracking_code}
                        </span>
                        <span className="text-[#11131B] font-medium">{sim.title}</span>
                      </div>
                      <StatusBadge value={sim.status} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-[#E5E7EB] flex justify-between items-center">
              <button
                type="button"
                onClick={() => handleDelete(selectedDetail.complaint.id)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#DC2626] hover:text-[#991B1B] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Record
              </button>
              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                className="px-4 py-2 rounded-md border border-[#E5E7EB] text-xs font-medium text-[#11131B]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Complaint Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="bg-white border border-[#E5E7EB] rounded-lg w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#11131B]">Log New Grievance</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1 text-[#64748B] hover:text-[#11131B]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#11131B] mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={newForm.title}
                  onChange={(e) => setNewForm({ ...newForm, title: e.target.value })}
                  placeholder="Concise issue summary"
                  className="w-full h-10 px-3 rounded-md border border-[#E5E7EB] text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#11131B] mb-1">
                    Department
                  </label>
                  <select
                    value={newForm.department}
                    onChange={(e) => setNewForm({ ...newForm, department: e.target.value })}
                    className="w-full h-10 px-3 rounded-md border border-[#E5E7EB] text-sm bg-white"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#11131B] mb-1">
                    Location
                  </label>
                  <select
                    value={newForm.location}
                    onChange={(e) => setNewForm({ ...newForm, location: e.target.value })}
                    className="w-full h-10 px-3 rounded-md border border-[#E5E7EB] text-sm bg-white"
                  >
                    {LOCATIONS.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#11131B] mb-1">
                  Description
                </label>
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  value={newForm.description}
                  onChange={(e) => setNewForm({ ...newForm, description: e.target.value })}
                  placeholder="Describe what happened, location details, and frequency..."
                  className="w-full p-3 rounded-md border border-[#E5E7EB] text-sm"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-[#525866] cursor-pointer">
                <input
                  type="checkbox"
                  checked={newForm.auto_analyze}
                  onChange={(e) => setNewForm({ ...newForm, auto_analyze: e.target.checked })}
                />
                <span>Run live Gemini triage & repeat similarity check</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-md border border-[#E5E7EB] text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 rounded-md bg-[#11131B] text-white text-xs font-medium disabled:opacity-60 cursor-pointer"
                >
                  {creating ? 'Saving...' : 'Create Grievance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
