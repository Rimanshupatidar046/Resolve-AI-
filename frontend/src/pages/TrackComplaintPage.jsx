import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { StatusBadge } from '../components/common/StatusBadge';
import { PublicHeader } from '../components/layout/PublicHeader';

export function TrackComplaintPage() {
  const [searchParams] = useSearchParams();
  const initialCode = searchParams.get('code') || '';
  const [code, setCode] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [record, setRecord] = useState(null);

  const lookup = async (targetCode) => {
    if (!targetCode.trim()) return;
    setLoading(true);
    setError('');
    try {
      const data = await api.trackComplaint(targetCode.trim());
      setRecord(data);
    } catch (err) {
      setRecord(null);
      setError(err.message || 'Grievance not found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!initialCode.trim()) return;
    let active = true;
    api
      .trackComplaint(initialCode.trim())
      .then((data) => {
        if (active) {
          setRecord(data);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setRecord(null);
          setError(err.message || 'Grievance not found.');
        }
      });
    return () => {
      active = false;
    };
  }, [initialCode]);

  function handleSubmit(e) {
    e.preventDefault();
    lookup(code);
  }

  return (
    <div className="min-h-screen bg-white text-[#11131B]">
      <PublicHeader variant="dark" />

      <main className="max-w-[820px] mx-auto px-5 sm:px-8 py-14 sm:py-20">
        <div className="w-7 h-0.5 bg-[#5252D4] mb-5" />
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#11131B] tracking-tight">
          Track Complaint Status
        </h1>
        <p className="text-sm sm:text-base text-[#525866] mt-2">
          Enter your ResolveAI tracking reference (e.g. <span className="font-mono text-[#11131B]">RS-2026-1001</span>) to view status and linked root-cause findings.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Enter tracking code (e.g. RS-2026-1001)"
              className="w-full h-11 pl-10 pr-4 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#5252D4]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="h-11 px-6 rounded-lg bg-[#11131B] text-white text-sm font-medium hover:bg-[#232738] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {loading ? 'Searching...' : 'Track Status'}
          </button>
        </form>

        {error && (
          <div className="mt-6 bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm rounded-lg px-4 py-3">
            {error}
          </div>
        )}

        {record?.complaint && (
          <div className="mt-8 border border-[#E5E7EB] rounded-lg overflow-hidden animate-fade-up">
            <div className="bg-[#FAFAFC] border-b border-[#E5E7EB] px-6 py-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-mono text-[#5252D4] font-semibold">
                  {record.complaint.tracking_code}
                </div>
                <h2 className="text-lg font-bold text-[#11131B] mt-0.5">
                  {record.complaint.title}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge value={record.complaint.status} />
                <StatusBadge value={record.complaint.severity} />
              </div>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-[#64748B] block">Department</span>
                  <span className="font-semibold text-[#11131B] mt-0.5 block">
                    {record.complaint.department}
                  </span>
                </div>
                <div>
                  <span className="text-[#64748B] block">Location</span>
                  <span className="font-semibold text-[#11131B] mt-0.5 block">
                    {record.complaint.location}
                  </span>
                </div>
                <div>
                  <span className="text-[#64748B] block">Pattern Flag</span>
                  <span className="font-semibold text-[#11131B] mt-0.5 block">
                    {record.complaint.is_repeat ? 'Repeat Cluster' : 'Standalone'}
                  </span>
                </div>
                <div>
                  <span className="text-[#64748B] block">Logged</span>
                  <span className="font-semibold text-[#11131B] mt-0.5 block tabular-nums">
                    {new Date(record.complaint.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">
                  Description
                </div>
                <p className="text-sm text-[#374151] leading-relaxed">
                  {record.complaint.description}
                </p>
              </div>

              {record.complaint.ai_summary && (
                <div className="bg-[#F6F7FA] border border-[#E5E7EB] rounded-lg p-4 space-y-1.5">
                  <div className="text-xs font-semibold text-[#5252D4]">AI Triage Summary</div>
                  <p className="text-sm text-[#374151]">{record.complaint.ai_summary}</p>
                </div>
              )}

              {record.root_cause && (
                <div className="border-t border-[#E5E7EB] pt-5 grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <div className="text-xs font-semibold text-[#5252D4] mb-1">
                      Identified Systemic Root Cause
                    </div>
                    <p className="text-sm text-[#11131B] leading-relaxed">
                      {record.root_cause.possible_root_cause}
                    </p>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-[#11131B] mb-1">
                      Corrective Action Underway
                    </div>
                    <p className="text-sm text-[#525866] leading-relaxed">
                      {record.root_cause.recommended_action}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
