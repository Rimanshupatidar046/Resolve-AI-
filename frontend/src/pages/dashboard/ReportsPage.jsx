import {
  ClipboardList,
  Download,
  FileText,
  Printer,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { api } from '../../api/client';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SystemSetupBanner } from '../../components/common/SystemSetupBanner';
import { DEPARTMENTS } from '../../constants/options';

export function ReportsPage() {
  const { health } = useOutletContext();
  const [days, setDays] = useState(30);
  const [department, setDepartment] = useState('All');
  const [report, setReport] = useState(null);
  const [brief, setBrief] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generatingBrief, setGeneratingBrief] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    api
      .getReportSummary({ days, department })
      .then((res) => {
        if (active) {
          setReport(res);
          setErrorMsg('');
        }
      })
      .catch((err) => {
        if (active) {
          setReport(null);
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
  }, [days, department]);

  async function handleGenerateBrief() {
    setGeneratingBrief(true);
    setErrorMsg('');
    try {
      const res = await api.generateReportBrief({
        days,
        department: department === 'All' ? null : department,
      });
      setBrief(res);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setGeneratingBrief(false);
    }
  }

  const stats = report?.complaint_statistics || {
    total: 0,
    pending: 0,
    in_progress: 0,
    escalated: 0,
    resolved: 0,
    repeat: 0,
    resolution_rate: 0,
    repeat_rate: 0,
    avg_resolution_hours: null,
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="print:hidden">
        <SystemSetupBanner health={health} />
      </div>

      {/* Header & Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-[#11131B] tracking-tight">
            Reports
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Structured grievance statistics, root-cause findings, preventive actions, and department SLA performance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={days}
            onChange={(e) => {
              setLoading(true);
              setDays(Number(e.target.value));
            }}
            className="h-9 px-3 rounded-md border border-[#E5E7EB] bg-white text-xs font-medium text-[#11131B]"
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
            <option value={365}>Last 12 months</option>
          </select>

          <select
            value={department}
            onChange={(e) => {
              setLoading(true);
              setDepartment(e.target.value);
            }}
            className="h-9 px-3 rounded-md border border-[#E5E7EB] bg-white text-xs font-medium text-[#11131B]"
          >
            <option value="All">All Departments</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleGenerateBrief}
            disabled={generatingBrief || !report}
            className="h-9 px-3.5 rounded-md bg-[#5252D4] text-white text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#4341C4] disabled:opacity-60 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {generatingBrief ? 'Synthesizing...' : 'Gemini Executive Brief'}
          </button>

          <a
            href={api.reportExportUrl({ format: 'markdown', days, department })}
            className="h-9 px-3 rounded-md border border-[#E5E7EB] bg-white text-xs font-medium text-[#11131B] hover:bg-[#F6F7FA] inline-flex items-center gap-1.5"
          >
            <FileText className="w-3.5 h-3.5" />
            Markdown
          </a>

          <a
            href={api.reportExportUrl({ format: 'csv', days, department })}
            className="h-9 px-3 rounded-md border border-[#E5E7EB] bg-white text-xs font-medium text-[#11131B] hover:bg-[#F6F7FA] inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </a>

          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 px-3 rounded-md bg-[#11131B] text-white text-xs font-medium hover:bg-[#232738] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / PDF
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm rounded-lg px-4 py-3">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="bg-white border border-[#E5E7EB] rounded-lg p-6 h-40 animate-pulse"
            />
          ))}
        </div>
      ) : !report ? (
        <EmptyState
          icon={ClipboardList}
          title="Report data unavailable"
          description="Connect Supabase in Settings and seed or submit complaints to generate live intelligence reports."
        />
      ) : (
        <div className="space-y-6">
          {/* Printable Report Banner */}
          <div className="bg-white border border-[#E5E7EB] rounded-lg p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="text-xs font-semibold uppercase tracking-widest text-[#5252D4]">
                ResolveAI Governance Report
              </div>
              <h2 className="text-xl font-bold text-[#11131B] mt-1">
                {report.department_scope} — Last {report.window_days} Days
              </h2>
            </div>
            <div className="text-xs text-[#64748B] tabular-nums">
              Generated: {new Date(report.generated_at).toLocaleString()}
            </div>
          </div>

          {/* Optional Gemini Executive Brief */}
          {brief?.brief && (
            <div className="bg-[#F6F7FA] border border-[#C7C8F5] rounded-lg p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#5252D4]">
                  <Sparkles className="w-4 h-4" />
                  <span>Gemini Executive Brief ({brief.model})</span>
                </div>
                <span className="text-[11px] text-[#64748B] tabular-nums">
                  {brief.tokens_used} tokens
                </span>
              </div>
              <p className="text-sm text-[#11131B] leading-relaxed">
                {brief.brief.executive_summary}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[#E5E7EB] text-xs">
                <div>
                  <div className="font-semibold text-[#11131B] mb-1.5">Critical Risks</div>
                  <ul className="space-y-1 text-[#374151] list-disc pl-4">
                    {brief.brief.critical_risks?.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-semibold text-[#11131B] mb-1.5">Department Highlights</div>
                  <ul className="space-y-1 text-[#374151] list-disc pl-4">
                    {brief.brief.department_highlights?.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-semibold text-[#5252D4] mb-1.5">Prevention Priorities</div>
                  <ul className="space-y-1 text-[#374151] list-disc pl-4">
                    {brief.brief.prevention_priorities?.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* 1. Complaint Statistics */}
          <section className="bg-white border border-[#E5E7EB] rounded-lg p-6 space-y-4">
            <h3 className="text-base font-bold text-[#11131B]">1. Complaint Statistics</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              {[
                { label: 'Total', value: stats.total },
                { label: 'Pending', value: stats.pending },
                { label: 'In Progress', value: stats.in_progress },
                { label: 'Escalated', value: stats.escalated },
                { label: 'Resolved', value: stats.resolved },
                { label: 'Repeat', value: stats.repeat },
                { label: 'Resolution %', value: `${stats.resolution_rate}%` },
                {
                  label: 'Avg Time',
                  value:
                    stats.avg_resolution_hours !== null ? `${stats.avg_resolution_hours}h` : '—',
                },
              ].map((cell) => (
                <div
                  key={cell.label}
                  className="bg-[#FAFAFC] border border-[#EAECEF] rounded-md p-3"
                >
                  <div className="text-[11px] text-[#64748B]">{cell.label}</div>
                  <div className="text-lg font-bold text-[#11131B] mt-1 tabular-nums">
                    {cell.value}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 2. Recurring Issues */}
          <section className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E7EB]">
              <h3 className="text-base font-bold text-[#11131B]">2. Recurring Issues</h3>
            </div>
            {report.recurring_issues?.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#EAECEF] bg-[#FAFAFC] text-xs text-[#64748B]">
                      <th className="py-3 px-6">Issue</th>
                      <th className="py-3 px-6">Department</th>
                      <th className="py-3 px-6">Locations</th>
                      <th className="py-3 px-6 text-right">Count</th>
                      <th className="py-3 px-6 text-right">Similarity</th>
                      <th className="py-3 px-6 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAECEF]">
                    {report.recurring_issues.map((item) => (
                      <tr key={item.id}>
                        <td className="py-3.5 px-6 font-medium text-[#11131B]">
                          {item.issue_title}
                        </td>
                        <td className="py-3.5 px-6 text-[#374151]">{item.department}</td>
                        <td className="py-3.5 px-6 text-[#64748B]">{item.location}</td>
                        <td className="py-3.5 px-6 text-right tabular-nums font-semibold">
                          {item.complaint_count}
                        </td>
                        <td className="py-3.5 px-6 text-right tabular-nums text-[#5252D4] font-semibold">
                          {Math.round(item.avg_similarity)}%
                        </td>
                        <td className="py-3.5 px-6 text-right">
                          <StatusBadge value={item.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-6 text-sm text-[#64748B]">
                No recurring clusters synthesized yet. Run a Root Cause Scan first.
              </div>
            )}
          </section>

          {/* 3. Root-Cause Findings */}
          <section className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E7EB]">
              <h3 className="text-base font-bold text-[#11131B]">3. Root-Cause Findings</h3>
            </div>
            {report.root_cause_findings?.length ? (
              <div className="divide-y divide-[#EAECEF]">
                {report.root_cause_findings.map((rc) => (
                  <div key={rc.id} className="p-6 grid grid-cols-1 md:grid-cols-12 gap-5">
                    <div className="md:col-span-4">
                      <div className="text-xs font-semibold text-[#5252D4] uppercase tracking-wider">
                        {rc.department}
                      </div>
                      <div className="text-sm font-bold text-[#11131B] mt-1">{rc.issue_title}</div>
                      <div className="text-xs text-[#64748B] mt-1 tabular-nums">
                        {rc.complaint_count} supporting reports
                      </div>
                    </div>
                    <div className="md:col-span-4 text-xs text-[#374151] leading-relaxed">
                      <strong className="text-[#11131B] block mb-1">Underlying Cause</strong>
                      {rc.possible_root_cause}
                    </div>
                    <div className="md:col-span-4 text-xs text-[#374151] leading-relaxed">
                      <strong className="text-[#11131B] block mb-1">Recommended Action</strong>
                      {rc.recommended_action}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-sm text-[#64748B]">No root-cause findings available yet.</div>
            )}
          </section>

          {/* 4. Preventive Recommendations */}
          <section className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E7EB]">
              <h3 className="text-base font-bold text-[#11131B]">4. Preventive Recommendations</h3>
            </div>
            {report.preventive_recommendations?.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#EAECEF] bg-[#FAFAFC] text-xs text-[#64748B]">
                      <th className="py-3 px-6">Action Plan</th>
                      <th className="py-3 px-6">Department / Owner</th>
                      <th className="py-3 px-6">Expected Impact</th>
                      <th className="py-3 px-6">Priority</th>
                      <th className="py-3 px-6 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAECEF]">
                    {report.preventive_recommendations.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3.5 px-6">
                          <div className="font-medium text-[#11131B]">{p.title}</div>
                          <div className="text-xs text-[#64748B] mt-0.5">
                            Problem: {p.problem_identified}
                          </div>
                        </td>
                        <td className="py-3.5 px-6 text-xs">
                          <div className="font-medium text-[#11131B]">{p.department}</div>
                          <div className="text-[#64748B]">{p.owner}</div>
                        </td>
                        <td className="py-3.5 px-6 text-xs text-[#374151] max-w-xs">
                          {p.expected_impact}
                        </td>
                        <td className="py-3.5 px-6">
                          <StatusBadge value={p.priority} />
                        </td>
                        <td className="py-3.5 px-6 text-right">
                          <StatusBadge value={p.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-6 text-sm text-[#64748B]">
                No preventive recommendations recorded yet.
              </div>
            )}
          </section>

          {/* 5. Department Performance */}
          <section className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E7EB]">
              <h3 className="text-base font-bold text-[#11131B]">5. Department Performance</h3>
            </div>
            {report.department_performance?.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#EAECEF] bg-[#FAFAFC] text-xs text-[#64748B]">
                      <th className="py-3 px-6">Department</th>
                      <th className="py-3 px-6 text-right">Total</th>
                      <th className="py-3 px-6 text-right">Pending</th>
                      <th className="py-3 px-6 text-right">Resolved</th>
                      <th className="py-3 px-6 text-right">Repeat</th>
                      <th className="py-3 px-6 text-right">Resolution Rate</th>
                      <th className="py-3 px-6 text-right">Repeat Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAECEF]">
                    {report.department_performance.map((d) => (
                      <tr key={d.department}>
                        <td className="py-3.5 px-6 font-medium text-[#11131B]">{d.department}</td>
                        <td className="py-3.5 px-6 text-right tabular-nums">{d.count}</td>
                        <td className="py-3.5 px-6 text-right tabular-nums text-[#64748B]">
                          {d.pending}
                        </td>
                        <td className="py-3.5 px-6 text-right tabular-nums text-[#16A34A] font-medium">
                          {d.resolved}
                        </td>
                        <td className="py-3.5 px-6 text-right tabular-nums text-[#5252D4] font-medium">
                          {d.repeat}
                        </td>
                        <td className="py-3.5 px-6 text-right tabular-nums font-semibold">
                          {d.resolution_rate}%
                        </td>
                        <td className="py-3.5 px-6 text-right tabular-nums text-[#64748B]">
                          {d.repeat_rate}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-6 text-sm text-[#64748B]">
                No department metrics available for this period.
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
