import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const STEPS = [
  {
    number: '01',
    title: 'Ingest & Triage',
    description:
      'Citizens or teams submit grievances via the clean intake form. FastAPI persists the record to Supabase and triggers Gemini severity & category triage.',
  },
  {
    number: '02',
    title: 'Embed & Cluster',
    description:
      'Gemini text embeddings map complaint descriptions into vector space, grouping recurring complaints across wards and departments with real similarity scores.',
  },
  {
    number: '03',
    title: 'Diagnose Root Cause',
    description:
      'Gemini 3.8 Flash examines each cluster to isolate the underlying infrastructure or policy failure and maps a clear causal chain.',
  },
  {
    number: '04',
    title: 'Prevent Recurrence',
    description:
      'Teams generate CAPA prevention playbooks in the Prevention Center, verify engineering milestones, and monitor repeat-complaint drops in Analytics.',
  },
];

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="border-t border-[#E5E7EB] bg-[#F6F7FA] py-20 sm:py-28">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="max-w-2xl mb-14">
          <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5252D4] mb-4">
            04 / How It Works
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#11131B] leading-[1.12] tracking-tight">
            From raw complaint intake to verified prevention.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {STEPS.map((step) => (
            <div
              key={step.number}
              className="bg-white border border-[#E5E7EB] rounded-lg p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-6">
                  <span className="text-xs font-bold tracking-widest text-[#5252D4] tabular-nums">
                    {step.number}
                  </span>
                  <span className="w-2 h-2 bg-[#E8E8FC] border border-[#5252D4]" />
                </div>
                <h3 className="text-base font-semibold text-[#11131B] mb-2.5">{step.title}</h3>
                <p className="text-sm text-[#525866] leading-relaxed">{step.description}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-14 bg-[#11131B] rounded-lg p-8 sm:p-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Ready to find the root cause behind recurring complaints?
            </h3>
            <p className="text-sm text-[#94A3B8] mt-2 max-w-xl">
              Explore the live operations workspace or submit a test grievance to watch Gemini triage and similarity matching in action.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/submit"
              className="px-4 py-2.5 rounded-lg border border-[#2D3245] text-sm font-medium text-white hover:bg-[#1C2030] transition-colors"
            >
              Submit Grievance
            </Link>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#5252D4] text-sm font-medium text-white hover:bg-[#4341C4] transition-colors"
            >
              Open Dashboard
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
