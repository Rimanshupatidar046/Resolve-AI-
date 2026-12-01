import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { StatusBadge } from '../components/common/StatusBadge';
import { PublicHeader } from '../components/layout/PublicHeader';
import { DEPARTMENTS, LOCATIONS } from '../constants/options';

function MinimalDocumentIllustration() {
  return (
    <svg
      viewBox="0 0 280 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-60 h-44 mt-10 select-none"
      aria-hidden="true"
    >
      <ellipse cx="140" cy="158" rx="92" ry="30" fill="#F1F2F6" />
      <rect x="86" y="28" width="108" height="134" rx="8" fill="#FFFFFF" stroke="#E2E4EC" strokeWidth="1.5" />
      <rect x="104" y="52" width="54" height="6" rx="2" fill="#D4D7E2" />
      <rect x="104" y="68" width="72" height="5" rx="2" fill="#E5E7EF" />
      <rect x="104" y="81" width="66" height="5" rx="2" fill="#E5E7EF" />
      <rect x="104" y="94" width="44" height="5" rx="2" fill="#E5E7EF" />
      <rect x="104" y="114" width="72" height="5" rx="2" fill="#E5E7EF" />
      <rect x="104" y="127" width="48" height="5" rx="2" fill="#E5E7EF" />
      <rect x="176" y="128" width="22" height="22" rx="3" fill="#5252D4" />
    </svg>
  );
}

export function SubmitGrievancePage() {
  const [form, setForm] = useState({
    department: '',
    location: '',
    title: '',
    description: '',
    reporter_name: '',
    reporter_email: '',
    auto_analyze: true,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.createComplaint(form);
      setResult(res);
    } catch (err) {
      setError(err.message || 'Unable to submit grievance.');
    } finally {
      setSubmitting(false);
    }
  }

  function resetForm() {
    setResult(null);
    setError('');
    setForm({
      department: '',
      location: '',
      title: '',
      description: '',
      reporter_name: '',
      reporter_email: '',
      auto_analyze: true,
    });
  }

  return (
    <div className="min-h-screen bg-white text-[#11131B]">
      <PublicHeader variant="dark" />

      <main className="max-w-[1140px] mx-auto px-5 sm:px-8 py-14 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left editorial column */}
          <div className="lg:col-span-5 animate-fade-up">
            <div className="w-7 h-0.5 bg-[#5252D4] mb-6" />
            <h1 className="text-4xl sm:text-[48px] font-extrabold text-[#11131B] leading-[1.06] tracking-[-0.03em]">
              Submit a Grievance
            </h1>
            <p className="text-base sm:text-lg text-[#525866] mt-4 leading-relaxed max-w-sm">
              Let us know your issue. We&apos;ll analyze patterns and resolve it faster.
            </p>

            <MinimalDocumentIllustration />

            <div className="mt-8 pt-6 border-t border-[#E5E7EB] text-xs text-[#64748B] space-y-1.5">
              <div>Already submitted a grievance?</div>
              <Link
                to="/track"
                className="inline-flex items-center gap-1.5 font-semibold text-[#5252D4] hover:text-[#4341C4]"
              >
                Track complaint status by reference ID
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Right bordered form card */}
          <div className="lg:col-span-7 animate-fade-up-delay-1">
            {result ? (
              <div className="bg-white border border-[#E5E7EB] rounded-lg p-7 sm:p-9 space-y-6">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#16A34A] mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      Grievance Recorded
                    </div>
                    <h2 className="text-2xl font-bold text-[#11131B] mt-1 tabular-nums">
                      {result.complaint.tracking_code}
                    </h2>
                  </div>
                </div>

                <div className="bg-[#F6F7FA] border border-[#E5E7EB] rounded-lg p-5 space-y-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#11131B]">{result.complaint.title}</span>
                    <StatusBadge value={result.complaint.severity} />
                  </div>
                  <div className="text-xs text-[#64748B]">
                    {result.complaint.department} · {result.complaint.location}
                  </div>
                  {result.ai_status === 'analyzed' && result.complaint.ai_summary ? (
                    <div className="pt-3 border-t border-[#E5E7EB] space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5252D4]">
                        <Sparkles className="w-3.5 h-3.5" />
                        Gemini Root-Cause Triage
                      </div>
                      <p className="text-sm text-[#374151] leading-relaxed">
                        {result.complaint.ai_summary}
                      </p>
                      {result.complaint.is_repeat && (
                        <div className="text-xs font-medium text-[#4341C4] bg-[#E8E8FC] px-3 py-1.5 rounded-md inline-block">
                          Repeat pattern flagged ({result.complaint.similarity_score}% semantic similarity)
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="pt-3 border-t border-[#E5E7EB] text-xs text-[#64748B]">
                      {result.ai_status === 'skipped_gemini_not_configured'
                        ? 'Stored in Supabase. Gemini auto-triage skipped because GEMINI_API_KEY is not configured yet.'
                        : result.ai_error
                          ? `Stored in Supabase. Gemini triage note: ${result.ai_error}`
                          : 'Stored in Supabase.'}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-2.5 rounded-lg border border-[#E5E7EB] text-sm font-medium text-[#11131B] hover:bg-[#F6F7FA] transition-colors"
                  >
                    Submit Another
                  </button>
                  <Link
                    to={`/track?code=${encodeURIComponent(result.complaint.tracking_code)}`}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#11131B] text-white text-sm font-medium hover:bg-[#232738] transition-colors"
                  >
                    View Tracking Status
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="bg-white border border-[#E5E7EB] rounded-lg p-6 sm:p-8 space-y-5"
              >
                {error && (
                  <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm rounded-md px-4 py-3">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#11131B] mb-1.5">
                      Department <span className="text-[#5252D4]">*</span>
                    </label>
                    <select
                      required
                      value={form.department}
                      onChange={(e) => setForm({ ...form, department: e.target.value })}
                      className="w-full h-11 px-3.5 rounded-md border border-[#E5E7EB] bg-white text-sm text-[#11131B] focus:outline-none focus:border-[#5252D4]"
                    >
                      <option value="">Select Department</option>
                      {DEPARTMENTS.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#11131B] mb-1.5">
                      Location <span className="text-[#5252D4]">*</span>
                    </label>
                    <select
                      required
                      value={form.location}
                      onChange={(e) => setForm({ ...form, location: e.target.value })}
                      className="w-full h-11 px-3.5 rounded-md border border-[#E5E7EB] bg-white text-sm text-[#11131B] focus:outline-none focus:border-[#5252D4]"
                    >
                      <option value="">Select Location</option>
                      {LOCATIONS.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#11131B] mb-1.5">
                    Issue Summary <span className="text-[#5252D4]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    placeholder="e.g. Low water pressure and morning outage in Ward 14"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-md border border-[#E5E7EB] bg-white text-sm text-[#11131B] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#5252D4]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#11131B] mb-1.5">
                    Complaint Description <span className="text-[#5252D4]">*</span>
                  </label>
                  <textarea
                    required
                    minLength={10}
                    rows={4}
                    placeholder="Describe your issue in detail..."
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full p-3.5 rounded-md border border-[#E5E7EB] bg-white text-sm text-[#11131B] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#5252D4] resize-y"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#525866] mb-1.5">
                      Reporter Name (optional)
                    </label>
                    <input
                      type="text"
                      placeholder="Your name"
                      value={form.reporter_name}
                      onChange={(e) => setForm({ ...form, reporter_name: e.target.value })}
                      className="w-full h-10 px-3.5 rounded-md border border-[#E5E7EB] bg-white text-sm text-[#11131B] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#5252D4]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#525866] mb-1.5">
                      Email for Updates (optional)
                    </label>
                    <input
                      type="email"
                      placeholder="name@example.com"
                      value={form.reporter_email}
                      onChange={(e) => setForm({ ...form, reporter_email: e.target.value })}
                      className="w-full h-10 px-3.5 rounded-md border border-[#E5E7EB] bg-white text-sm text-[#11131B] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#5252D4]"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2.5 text-xs text-[#525866] cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={form.auto_analyze}
                    onChange={(e) => setForm({ ...form, auto_analyze: e.target.checked })}
                    className="rounded border-[#D1D5DB] text-[#5252D4] focus:ring-[#5252D4]"
                  />
                  <span>
                    Run instant Gemini severity triage and repeat-pattern similarity check on submit
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 rounded-lg bg-[#11131B] text-white text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#232738] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting ? 'Submitting Grievance...' : 'Submit Complaint'}
                  {!submitting && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
