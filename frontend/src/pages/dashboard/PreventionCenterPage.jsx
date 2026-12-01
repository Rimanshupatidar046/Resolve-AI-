import { CheckSquare, Plus, ShieldCheck, Sparkles, Square, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { api } from '../../api/client';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SystemSetupBanner } from '../../components/common/SystemSetupBanner';
import { DEPARTMENTS, PREVENTION_STATUSES, SEVERITY_LEVELS } from '../../constants/options';

export function PreventionCenterPage() {
  const { health } = useOutletContext();
  const [plans, setPlans] = useState([]);
  const [rootCauses, setRootCauses] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [generatingAll, setGeneratingAll] = useState(false);
  const [selectedRcId, setSelectedRcId] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const [newPlan, setNewPlan] = useState({
    problem_identified: '',
    underlying_cause: '',
    title: '',
    department: DEPARTMENTS[0],
    owner: '',
    priority: 'high',
    expected_reduction_pct: 45,
    expected_impact: '',
    rationale: '',
  });

  const loadData = useCallback(() => {
    setLoading(true);
    setErrorMsg('');
    setReloadTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.listPrevention({ status: statusFilter, department: departmentFilter }),
      api.listRootCauses(),
    ])
      .then(([prevRes, rcRes]) => {
        if (!active) return;
        setPlans(prevRes.items || []);
        setErrorMsg('');
        const rcs = rcRes.items || [];
        setRootCauses(rcs);
        if (rcs.length > 0) {
          setSelectedRcId((prev) => prev || rcs[0].id);
        }
      })
      .catch((err) => {
        if (!active) return;
        setPlans([]);
        if (err.code !== 'SUPABASE_NOT_CONFIGURED') {
          setErrorMsg(err.message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter, departmentFilter, reloadTick]);

  async function handleGeneratePlaybook() {
    if (!selectedRcId) return;
    setGenerating(true);
    setErrorMsg('');
    setInfoMsg('');
    try {
      await api.generatePrevention({ root_cause_id: selectedRcId });
      setInfoMsg('Generated AI preventive recommendation via Gemini and saved to Prevention Center.');
      loadData();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setGenerating(false);
    }
  }

  async function handleGenerateAll() {
    setGeneratingAll(true);
    setErrorMsg('');
    setInfoMsg('');
    try {
      const res = await api.generateAllPrevention();
      setInfoMsg(
        res.generated_count > 0
          ? `Generated ${res.generated_count} AI preventive recommendations from root-cause clusters.`
          : res.message || 'All active root causes already have recommendations.',
      );
      loadData();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setGeneratingAll(false);
    }
  }

  async function handleStatusUpdate(planId, newStatus) {
    setErrorMsg('');
    try {
      const res = await api.updatePrevention(planId, { status: newStatus });
      setPlans((prev) => prev.map((p) => (p.id === planId ? { ...p, ...res.item } : p)));
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handlePriorityUpdate(planId, newPriority) {
    setErrorMsg('');
    try {
      const res = await api.updatePrevention(planId, { priority: newPriority });
      setPlans((prev) => prev.map((p) => (p.id === planId ? { ...p, ...res.item } : p)));
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleToggleStep(plan, stepId) {
    const nextChecklist = (plan.checklist || []).map((item) =>
      item.id === stepId ? { ...item, done: !item.done } : item,
    );
    const doneCount = nextChecklist.filter((i) => i.done).length;
    const estReduction =
      nextChecklist.length > 0
        ? Math.round((doneCount / nextChecklist.length) * (plan.expected_reduction_pct || 40))
        : 0;
    try {
      const res = await api.updatePrevention(plan.id, {
        checklist: nextChecklist,
        actual_reduction_pct: estReduction,
      });
      setPlans((prev) => prev.map((p) => (p.id === plan.id ? { ...p, ...res.item } : p)));
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleDelete(planId) {
    try {
      await api.deletePrevention(planId);
      setPlans((prev) => prev.filter((p) => p.id !== planId));
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleCreateManual(e) {
    e.preventDefault();
    setErrorMsg('');
    try {
      await api.createPrevention({
        ...newPlan,
        status: 'pending',
        checklist: [
          { id: 'step-1', step: 'Inspect affected asset and verify underlying cause', done: false },
          { id: 'step-2', step: 'Deploy permanent engineering or process fix', done: false },
          { id: 'step-3', step: 'Monitor repeat complaint rate over 14 days', done: false },
        ],
      });
      setCreateOpen(false);
      setNewPlan({
        problem_identified: '',
        underlying_cause: '',
        title: '',
        department: DEPARTMENTS[0],
        owner: '',
        priority: 'high',
        expected_reduction_pct: 45,
        expected_impact: '',
        rationale: '',
      });
      loadData();
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <SystemSetupBanner health={health} />

      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-[#11131B] tracking-tight">
            Prevention Center
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Review, approve, and implement AI-powered preventive recommendations to eliminate repeat complaints.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {rootCauses.length > 0 && (
            <>
              <div className="flex items-center gap-2 bg-white border border-[#E5E7EB] rounded-lg p-1">
                <select
                  value={selectedRcId}
                  onChange={(e) => setSelectedRcId(e.target.value)}
                  className="h-8 px-2.5 text-xs font-medium text-[#11131B] bg-transparent focus:outline-none max-w-[180px]"
                >
                  {rootCauses.map((rc) => (
                    <option key={rc.id} value={rc.id}>
                      {rc.issue_title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={generating}
                  onClick={handleGeneratePlaybook}
                  className="h-8 px-3 rounded-md bg-[#5252D4] text-white text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#4341C4] disabled:opacity-60 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {generating ? 'Generating...' : 'Generate AI Action'}
                </button>
              </div>

              <button
                type="button"
                disabled={generatingAll}
                onClick={handleGenerateAll}
                className="h-10 px-3.5 rounded-lg border border-[#E5E7EB] bg-white text-xs font-medium text-[#11131B] hover:bg-[#F6F7FA] disabled:opacity-60 cursor-pointer"
              >
                {generatingAll ? 'Generating All...' : 'Auto-Generate All'}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="h-10 px-4 rounded-lg bg-[#11131B] text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-[#232738] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Plan
          </button>
        </div>
      </div>

      {/* Status Filter Tabs + Department Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#E5E7EB] pb-3">
        <div className="flex flex-wrap gap-2">
          {[{ value: 'All', label: 'All Recommendations' }, ...PREVENTION_STATUSES].map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                statusFilter === tab.value
                  ? 'bg-[#E8E8FC] text-[#4341C4] font-semibold'
                  : 'text-[#64748B] hover:bg-[#F6F7FA] hover:text-[#11131B]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <select
          aria-label="Filter recommendations by department"
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
          className="h-8 px-2.5 rounded-md border border-[#E5E7EB] bg-white text-xs font-medium text-[#11131B] w-full sm:w-auto"
        >
          <option value="All">All Departments</option>
          {DEPARTMENTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      {infoMsg && (
        <div className="bg-[#F6F7FA] border border-[#C7C8F5] text-[#4341C4] text-sm rounded-lg px-4 py-3">
          {infoMsg}
        </div>
      )}

      {errorMsg && (
        <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm rounded-lg px-4 py-3">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {[0, 1].map((idx) => (
            <div
              key={idx}
              className="bg-white border border-[#E5E7EB] rounded-lg p-6 space-y-4 animate-pulse"
            >
              <div className="h-4 w-1/3 bg-[#EEF0F4] rounded" />
              <div className="h-6 w-3/4 bg-[#EEF0F4] rounded" />
              <div className="h-16 w-full bg-[#F6F7FA] rounded" />
              <div className="h-10 w-full bg-[#F6F7FA] rounded" />
            </div>
          ))}
        </div>
      ) : plans.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No preventive recommendations in this status"
          description="Run a Root Cause Scan first, then generate AI-powered preventive recommendations via Gemini or log one manually."
          action={
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="px-4 py-2 rounded-lg bg-[#11131B] text-white text-xs font-medium"
            >
              Create Recommendation
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {plans.map((plan) => {
            const checklist = plan.checklist || [];
            const doneCount = checklist.filter((i) => i.done).length;
            const progressPct =
              checklist.length > 0 ? Math.round((doneCount / checklist.length) * 100) : 0;
            const supporting = plan.supporting_complaints || [];

            return (
              <div
                key={plan.id}
                className="bg-white border border-[#E5E7EB] rounded-lg p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  {/* Top Header + Status Admin Control */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5252D4]">
                          {plan.department}
                        </span>
                        <StatusBadge value={plan.priority} />
                        <StatusBadge value={plan.status} />
                      </div>
                      <h2 className="text-base font-bold text-[#11131B] leading-snug">
                        {plan.title}
                      </h2>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        aria-label="Update recommendation priority"
                        value={plan.priority}
                        onChange={(e) => handlePriorityUpdate(plan.id, e.target.value)}
                        className="h-8 px-2 rounded-md border border-[#E5E7EB] bg-white text-xs font-medium text-[#374151]"
                      >
                        {SEVERITY_LEVELS.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label="Update recommendation status"
                        value={plan.status}
                        onChange={(e) => handleStatusUpdate(plan.id, e.target.value)}
                        className="h-8 px-2.5 rounded-md border border-[#E5E7EB] bg-[#FAFAFC] text-xs font-medium text-[#11131B]"
                      >
                        {PREVENTION_STATUSES.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Structured Repeat Complaint Prevention Engine Fields */}
                  <div className="bg-[#F6F7FA] border border-[#E5E7EB] rounded-md p-4 space-y-3 text-xs">
                    <div>
                      <span className="font-semibold uppercase tracking-wider text-[#64748B] block text-[10px]">
                        Problem Identified
                      </span>
                      <p className="text-[#11131B] font-medium mt-0.5 leading-relaxed">
                        {plan.problem_identified || plan.root_cause?.issue_title || plan.title}
                      </p>
                    </div>

                    <div className="border-t border-[#E5E7EB] pt-2.5">
                      <span className="font-semibold uppercase tracking-wider text-[#64748B] block text-[10px]">
                        Possible Underlying Cause
                      </span>
                      <p className="text-[#374151] mt-0.5 leading-relaxed">
                        {plan.underlying_cause || plan.root_cause?.possible_root_cause || plan.rationale}
                      </p>
                    </div>

                    <div className="border-t border-[#E5E7EB] pt-2.5">
                      <span className="font-semibold uppercase tracking-wider text-[#5252D4] block text-[10px]">
                        Recommended Preventive Action
                      </span>
                      <p className="text-[#374151] mt-0.5 leading-relaxed">{plan.rationale}</p>
                    </div>
                  </div>

                  {/* Responsible Dept / Priority / Expected Impact */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border border-[#E5E7EB] rounded-md p-3.5 text-xs">
                    <div>
                      <span className="text-[#64748B] block">Responsible Dept</span>
                      <span className="font-semibold text-[#11131B] mt-0.5 block">
                        {plan.department}
                      </span>
                      <span className="text-[11px] text-[#64748B] block truncate">
                        {plan.owner}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#64748B] block">Expected Impact</span>
                      <span className="font-semibold text-[#5252D4] mt-0.5 block tabular-nums">
                        -{plan.expected_reduction_pct}% repeat rate
                      </span>
                      <span className="text-[11px] text-[#64748B] block line-clamp-2">
                        {plan.expected_impact}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#64748B] block">Progress</span>
                      <span className="font-semibold text-[#11131B] mt-0.5 block tabular-nums">
                        {doneCount}/{checklist.length} milestones ({progressPct}%)
                      </span>
                    </div>
                  </div>

                  {/* Supporting Complaints */}
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-2">
                      Supporting Complaints ({supporting.length})
                    </div>
                    {supporting.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {supporting.map((comp) => (
                          <Link
                            key={comp.id || comp.tracking_code}
                            to={`/dashboard/complaints?q=${encodeURIComponent(comp.tracking_code)}`}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#FAFAFC] border border-[#E5E7EB] hover:border-[#5252D4] text-[11px] text-[#11131B]"
                            title={comp.title}
                          >
                            <span className="font-mono font-semibold text-[#5252D4]">
                              {comp.tracking_code}
                            </span>
                            <span className="text-[#64748B] max-w-[140px] truncate">
                              {comp.title}
                            </span>
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#94A3B8]">
                        No individual complaints linked yet.
                      </p>
                    )}
                  </div>

                  {/* Verification Checklist */}
                  {checklist.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                        Implementation Checklist
                      </div>
                      {checklist.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleToggleStep(plan, item.id)}
                          className="w-full text-left flex items-start gap-2.5 py-1.5 px-2 rounded hover:bg-[#FAFAFC] text-xs cursor-pointer"
                        >
                          {item.done ? (
                            <CheckSquare className="w-4 h-4 text-[#5252D4] shrink-0 mt-0.5" />
                          ) : (
                            <Square className="w-4 h-4 text-[#94A3B8] shrink-0 mt-0.5" />
                          )}
                          <span
                            className={
                              item.done ? 'line-through text-[#94A3B8]' : 'text-[#374151]'
                            }
                          >
                            {item.step}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[#EAECEF] flex items-center justify-between text-xs">
                  <span className="text-[#64748B] tabular-nums">
                    Created {new Date(plan.created_at).toLocaleDateString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(plan.id)}
                    className="inline-flex items-center gap-1 text-[#94A3B8] hover:text-[#DC2626] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="bg-white border border-[#E5E7EB] rounded-lg w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#11131B]">New Preventive Recommendation</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1 text-[#64748B] hover:text-[#11131B]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateManual} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#11131B] mb-1">
                  Problem Identified
                </label>
                <input
                  type="text"
                  value={newPlan.problem_identified}
                  onChange={(e) => setNewPlan({ ...newPlan, problem_identified: e.target.value })}
                  placeholder="e.g. Recurring morning water pressure collapse in Ward 14"
                  className="w-full h-10 px-3 rounded-md border border-[#E5E7EB] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#11131B] mb-1">
                  Possible Underlying Cause
                </label>
                <input
                  type="text"
                  value={newPlan.underlying_cause}
                  onChange={(e) => setNewPlan({ ...newPlan, underlying_cause: e.target.value })}
                  placeholder="e.g. Corroded feeder junction valve drops line pressure during peak draw"
                  className="w-full h-10 px-3 rounded-md border border-[#E5E7EB] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#11131B] mb-1">
                  Recommended Preventive Action
                </label>
                <input
                  type="text"
                  required
                  value={newPlan.title}
                  onChange={(e) => setNewPlan({ ...newPlan, title: e.target.value })}
                  placeholder="e.g. Replace main junction valve and install pressure telemetry"
                  className="w-full h-10 px-3 rounded-md border border-[#E5E7EB] text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#11131B] mb-1">
                    Responsible Department
                  </label>
                  <select
                    value={newPlan.department}
                    onChange={(e) => setNewPlan({ ...newPlan, department: e.target.value })}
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
                    Owner Team
                  </label>
                  <input
                    type="text"
                    required
                    value={newPlan.owner}
                    onChange={(e) => setNewPlan({ ...newPlan, owner: e.target.value })}
                    placeholder="e.g. Field Maintenance Ops"
                    className="w-full h-10 px-3 rounded-md border border-[#E5E7EB] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#11131B] mb-1">
                    Priority
                  </label>
                  <select
                    value={newPlan.priority}
                    onChange={(e) => setNewPlan({ ...newPlan, priority: e.target.value })}
                    className="w-full h-10 px-3 rounded-md border border-[#E5E7EB] text-sm bg-white"
                  >
                    {SEVERITY_LEVELS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#11131B] mb-1">
                    Expected Repeat Drop (%)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={95}
                    value={newPlan.expected_reduction_pct}
                    onChange={(e) =>
                      setNewPlan({ ...newPlan, expected_reduction_pct: Number(e.target.value) })
                    }
                    className="w-full h-10 px-3 rounded-md border border-[#E5E7EB] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#11131B] mb-1">
                  Expected Impact
                </label>
                <input
                  type="text"
                  value={newPlan.expected_impact}
                  onChange={(e) => setNewPlan({ ...newPlan, expected_impact: e.target.value })}
                  placeholder="e.g. Eliminates recurring morning outages across Ward 14"
                  className="w-full h-10 px-3 rounded-md border border-[#E5E7EB] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#11131B] mb-1">
                  Action Details &amp; Rationale
                </label>
                <textarea
                  required
                  minLength={5}
                  rows={3}
                  value={newPlan.rationale}
                  onChange={(e) => setNewPlan({ ...newPlan, rationale: e.target.value })}
                  placeholder="How does this change eliminate the recurring failure?"
                  className="w-full p-3 rounded-md border border-[#E5E7EB] text-sm"
                />
              </div>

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
                  className="px-4 py-2 rounded-md bg-[#11131B] text-white text-xs font-medium cursor-pointer"
                >
                  Save Recommendation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
