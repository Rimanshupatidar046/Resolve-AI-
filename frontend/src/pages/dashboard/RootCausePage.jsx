import { ArrowRight, GitBranch, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { api } from '../../api/client';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SystemSetupBanner } from '../../components/common/SystemSetupBanner';

export function RootCausePage() {
  const { health } = useOutletContext();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [reloadTick, setReloadTick] = useState(0);

  const loadRootCauses = useCallback(() => {
    setLoading(true);
    setErrorMsg('');
    setReloadTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let active = true;
    api
      .listRootCauses()
      .then((res) => {
        if (!active) return;
        const list = res.items || [];
        setItems(list);
        setErrorMsg('');
        if (list.length > 0) {
          setSelectedId((prev) => (prev && list.some((r) => r.id === prev) ? prev : list[0].id));
        } else {
          setSelectedId(null);
        }
      })
      .catch((err) => {
        if (!active) return;
        setItems([]);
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
  }, [reloadTick]);

  async function handleScan() {
    setScanning(true);
    setErrorMsg('');
    try {
      await api.scanRootCauses();
      await loadRootCauses();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setScanning(false);
    }
  }

  async function handlePromoteToPrevention(rootCauseId) {
    setGenerating(true);
    setErrorMsg('');
    try {
      await api.generatePrevention({ root_cause_id: rootCauseId });
      navigate('/dashboard/prevention');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setGenerating(false);
    }
  }

  const selected = items.find((r) => r.id === selectedId) || items[0] || null;

  return (
    <div className="space-y-6 animate-fade-up">
      <SystemSetupBanner health={health} />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-[#11131B] tracking-tight">
            Root Cause Analysis
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            AI-powered insights to identify the real cause.
          </p>
        </div>

        <button
          type="button"
          onClick={handleScan}
          disabled={scanning}
          className="h-10 px-4 rounded-lg bg-[#11131B] text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-[#232738] disabled:opacity-60 transition-colors cursor-pointer shrink-0"
        >
          <Sparkles className="w-4 h-4 text-[#A4A4F4]" />
          {scanning ? 'Scanning Clusters...' : 'Scan Complaints with Gemini'}
        </button>
      </div>

      {errorMsg && (
        <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm rounded-lg px-4 py-3">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-[#E5E7EB] rounded-lg p-10 text-center text-sm text-[#64748B]">
          Loading root-cause clusters...
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={GitBranch}
          title="No root cause clusters synthesized yet"
          description="Click 'Scan Complaints with Gemini' to embed active complaints, detect semantic clusters, and synthesize systemic root causes."
          action={
            <button
              type="button"
              onClick={handleScan}
              disabled={scanning}
              className="px-4 py-2 rounded-lg bg-[#5252D4] text-white text-xs font-medium hover:bg-[#4341C4] cursor-pointer"
            >
              {scanning ? 'Running Scan...' : 'Run Gemini Root-Cause Scan'}
            </button>
          }
        />
      ) : (
        <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
          {/* Card Header */}
          <div className="px-6 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#11131B]">Recurring Complaints</h2>
            <Link
              to="/dashboard/complaints?repeat=true"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#5252D4] hover:text-[#4341C4]"
            >
              View All
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Recurring Complaints Table matching reference bottom-right */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EAECEF] text-xs font-medium text-[#64748B]">
                  <th className="py-3.5 px-6">Issue</th>
                  <th className="py-3.5 px-6">Department</th>
                  <th className="py-3.5 px-6 text-right">Count</th>
                  <th className="py-3.5 px-6 text-right">Similarity</th>
                  <th className="py-3.5 px-6 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAECEF] text-sm">
                {items.map((rc) => {
                  const isActive = selected?.id === rc.id;
                  return (
                    <tr
                      key={rc.id}
                      onClick={() => setSelectedId(rc.id)}
                      className={`cursor-pointer transition-colors ${
                        isActive ? 'bg-[#F4F5FA]' : 'hover:bg-[#FAFAFC]'
                      }`}
                    >
                      <td className="py-4 px-6 font-medium text-[#11131B]">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isActive ? 'bg-[#5252D4]' : 'bg-transparent'
                            }`}
                          />
                          <span>{rc.issue_title}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-[#374151]">{rc.department}</td>
                      <td className="py-4 px-6 text-right font-medium text-[#11131B] tabular-nums">
                        {rc.complaint_count}
                      </td>
                      <td className="py-4 px-6 text-right font-semibold text-[#11131B] tabular-nums">
                        {Math.round(rc.avg_similarity)}%
                      </td>
                      <td className="py-4 px-6 text-right">
                        <StatusBadge value={rc.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* 2-Column Split Root Cause & Recommended Action Panel matching reference */}
          {selected && (
            <div className="bg-[#F6F7FB] border-t border-[#E5E7EB] grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-6 p-6 border-b md:border-b-0 md:border-r border-[#E5E7EB] space-y-4">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#5252D4]" />
                  <h3 className="text-sm font-bold text-[#11131B]">Possible Root Cause</h3>
                </div>
                <p className="text-sm text-[#374151] leading-relaxed">
                  {selected.possible_root_cause}
                </p>

                {Array.isArray(selected.causal_chain) && selected.causal_chain.length > 0 && (
                  <div className="pt-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-2">
                      Causal Chain
                    </div>
                    <div className="space-y-1.5">
                      {selected.causal_chain.map((step, idx) => (
                        <div key={idx} className="flex items-start gap-2 text-xs text-[#374151]">
                          <span className="font-mono text-[#5252D4] font-semibold">
                            0{idx + 1}
                          </span>
                          <span>{step}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selected.linked_complaints?.length > 0 && (
                  <div className="pt-2 flex flex-wrap gap-1.5">
                    {selected.linked_complaints.map((c) => (
                      <Link
                        key={c.id}
                        to={`/dashboard/complaints?q=${encodeURIComponent(c.tracking_code)}`}
                        className="px-2 py-0.5 rounded bg-white border border-[#E5E7EB] font-mono text-[11px] text-[#5252D4] hover:border-[#5252D4]"
                      >
                        {c.tracking_code}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="md:col-span-6 p-6 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-[#11131B]">Recommended Action</h3>
                  <p className="text-sm text-[#374151] leading-relaxed">
                    {selected.recommended_action}
                  </p>
                  {selected.evidence_summary && (
                    <p className="text-xs text-[#64748B] leading-relaxed pt-1">
                      Evidence: {selected.evidence_summary}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-[#64748B]">
                    Scope: <strong className="text-[#11131B]">{selected.location || 'Multiple'}</strong>
                  </span>
                  <button
                    type="button"
                    disabled={generating}
                    onClick={() => handlePromoteToPrevention(selected.id)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#11131B] text-white text-xs font-medium hover:bg-[#232738] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {generating ? 'Creating Playbook...' : 'Generate Prevention Plan'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
