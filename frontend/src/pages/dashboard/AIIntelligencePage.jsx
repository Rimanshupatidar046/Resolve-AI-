import { ArrowRight, RotateCcw, Send, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { api } from '../../api/client';
import { SystemSetupBanner } from '../../components/common/SystemSetupBanner';
import { DEPARTMENTS } from '../../constants/options';

const SUGGESTED_PROMPTS = [
  'Which recurring issues pose the highest repeat-complaint risk right now?',
  'Summarize systemic root causes across Water Department and Electricity Board.',
  'Which locations need urgent infrastructure intervention to cut pending backlogs?',
];

export function AIIntelligencePage() {
  const { health } = useOutletContext();
  const [question, setQuestion] = useState('');
  const [department, setDepartment] = useState('All');
  const [interactionId, setInteractionId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadLogs = useCallback(async () => {
    try {
      const res = await api.listAiLogs(15);
      setLogs(res.items || []);
    } catch {
      setLogs([]);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api
      .listAiLogs(15)
      .then((res) => {
        if (active) setLogs(res.items || []);
      })
      .catch(() => {
        if (active) setLogs([]);
      });
    return () => {
      active = false;
    };
  }, []);

  async function askGemini(promptText) {
    const q = (promptText ?? question).trim();
    if (!q) return;
    setErrorMsg('');
    setLoading(true);
    if (!promptText) setQuestion('');

    try {
      const res = await api.queryIntelligence({
        question: q,
        department,
        previous_interaction_id: interactionId,
      });
      setInteractionId(res.interaction_id || null);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          question: q,
          department,
          model: res.model,
          tokens: res.tokens_used,
          groundedCount: res.grounded_complaint_count,
          result: res.result,
        },
      ]);
      await loadLogs();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function runPatternScan() {
    setScanning(true);
    setErrorMsg('');
    try {
      const res = await api.scanRootCauses();
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          question: 'Run full semantic embedding cluster & root-cause synthesis scan',
          department: 'All',
          model: res.model,
          tokens: res.tokens_used,
          groundedCount: res.scanned_complaints,
          result: {
            executive_answer: `Clustered ${res.scanned_complaints} Supabase grievance records using Gemini embeddings and synthesized ${res.root_causes.length} systemic root-cause patterns.`,
            key_findings: res.root_causes.map(
              (rc) =>
                `${rc.issue_title} (${rc.department}) — ${rc.complaint_count} complaints at ${Math.round(rc.avg_similarity)}% similarity`,
            ),
            cited_tracking_codes: [],
            recommended_next_steps: [
              'Review diagnosed causal chains in Root Cause Analysis.',
              'Generate CAPA prevention plans for high-volume clusters.',
            ],
            confidence_note: 'Generated directly via Gemini Embeddings + Gemini 3.8 Flash structured reasoning.',
          },
        },
      ]);
      await loadLogs();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setScanning(false);
    }
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <SystemSetupBanner health={health} />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-[#11131B] tracking-tight">
            AI Intelligence
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Query live Supabase grievance data with Gemini 3.8 Flash and inspect real embedding clusters.
          </p>
        </div>

        <button
          type="button"
          onClick={runPatternScan}
          disabled={scanning}
          className="h-10 px-4 rounded-lg bg-[#11131B] text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-[#232738] disabled:opacity-60 transition-colors cursor-pointer shrink-0"
        >
          <Sparkles className="w-4 h-4 text-[#A4A4F4]" />
          {scanning ? 'Clustering with Gemini...' : 'Run Pattern Scan'}
        </button>
      </div>

      {errorMsg && (
        <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm rounded-lg px-4 py-3">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Intelligence Copilot */}
        <div className="lg:col-span-8 bg-white border border-[#E5E7EB] rounded-lg overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-[#E5E7EB] bg-[#FAFAFC] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-semibold text-[#11131B]">Scope:</span>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="h-8 px-2.5 rounded border border-[#E5E7EB] bg-white text-xs font-medium text-[#11131B]"
              >
                <option value="All">All Departments</option>
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            {interactionId && (
              <button
                type="button"
                onClick={() => {
                  setInteractionId(null);
                  setMessages([]);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#11131B] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                New Thread
              </button>
            )}
          </div>

          <div className="p-5 space-y-5 min-h-[380px] max-h-[600px] overflow-y-auto">
            {messages.length === 0 ? (
              <div className="py-6 space-y-5">
                <div>
                  <h2 className="text-base font-semibold text-[#11131B]">
                    Ask grounded questions across live complaints
                  </h2>
                  <p className="text-xs text-[#64748B] mt-1">
                    Responses strictly reference real Supabase records and cite exact tracking codes. Zero fabricated answers.
                  </p>
                </div>

                <div className="space-y-2">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => askGemini(prompt)}
                      disabled={loading}
                      className="w-full text-left px-4 py-3 rounded-md border border-[#E5E7EB] bg-[#FAFAFC] hover:bg-[#F6F7FA] hover:border-[#C7C8F5] text-xs font-medium text-[#11131B] flex items-center justify-between gap-3 transition-colors cursor-pointer"
                    >
                      <span>{prompt}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#5252D4] shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div key={msg.id} className="space-y-3 border-b border-[#EAECEF] pb-5 last:border-b-0">
                  <div className="bg-[#F6F7FA] border border-[#E5E7EB] rounded-md px-4 py-2.5 text-sm font-medium text-[#11131B]">
                    {msg.question}
                  </div>

                  <div className="space-y-3 pl-1">
                    <p className="text-sm text-[#1F2433] leading-relaxed">
                      {msg.result.executive_answer}
                    </p>

                    {msg.result.key_findings?.length > 0 && (
                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">
                          Key Findings
                        </div>
                        <ul className="space-y-1 text-xs text-[#374151] list-disc pl-4">
                          {msg.result.key_findings.map((f, idx) => (
                            <li key={idx}>{f}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {msg.result.cited_tracking_codes?.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-[#64748B] mr-1">
                          Citations:
                        </span>
                        {msg.result.cited_tracking_codes.map((code) => (
                          <Link
                            key={code}
                            to={`/dashboard/complaints?q=${encodeURIComponent(code)}`}
                            className="px-2 py-0.5 rounded bg-[#E8E8FC] text-[#4341C4] font-mono text-[11px] font-semibold hover:bg-[#D8D8FA]"
                          >
                            {code}
                          </Link>
                        ))}
                      </div>
                    )}

                    {msg.result.recommended_next_steps?.length > 0 && (
                      <div className="bg-[#FAFAFC] border border-[#E5E7EB] rounded-md p-3">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5252D4] mb-1">
                          Recommended Next Steps
                        </div>
                        <ul className="space-y-1 text-xs text-[#374151]">
                          {msg.result.recommended_next_steps.map((step, i) => (
                            <li key={i}>• {step}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="text-[11px] text-[#64748B] flex flex-wrap items-center gap-3 tabular-nums">
                      <span>Model: {msg.model}</span>
                      <span>Grounded records: {msg.groundedCount}</span>
                      <span>Tokens: {msg.tokens}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              askGemini();
            }}
            className="p-4 border-t border-[#E5E7EB] bg-[#FAFAFC] flex gap-2.5"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about recurring issues, root causes, or regional patterns..."
              className="flex-1 h-10 px-3.5 rounded-md border border-[#E5E7EB] bg-white text-sm focus:outline-none focus:border-[#5252D4]"
            />
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="h-10 px-4 rounded-md bg-[#5252D4] text-white text-sm font-medium inline-flex items-center gap-1.5 hover:bg-[#4341C4] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              {loading ? 'Thinking...' : 'Ask'}
            </button>
          </form>
        </div>

        {/* Right Gemini Inference Audit Log */}
        <div className="lg:col-span-4 bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E5E7EB] bg-[#FAFAFC]">
            <h2 className="text-sm font-semibold text-[#11131B]">Gemini Audit Trail</h2>
          </div>

          {logs.length === 0 ? (
            <div className="p-6 text-xs text-[#64748B] leading-relaxed">
              No Gemini interactions logged yet. Run a triage, root-cause scan, or intelligence query to record verifiable inference telemetry.
            </div>
          ) : (
            <div className="divide-y divide-[#EAECEF] max-h-[540px] overflow-y-auto">
              {logs.map((log) => (
                <div key={log.id} className="p-4 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold uppercase tracking-wider text-[#5252D4]">
                      {log.interaction_type.replace('_', ' ')}
                    </span>
                    <span className="text-[#64748B] tabular-nums">{log.tokens_used} tok</span>
                  </div>
                  <div className="text-xs font-medium text-[#11131B] line-clamp-1">
                    {log.prompt_or_query}
                  </div>
                  <div className="text-[11px] text-[#64748B] line-clamp-2">
                    {log.response_summary}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
