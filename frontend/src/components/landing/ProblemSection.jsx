import { ArrowRight } from 'lucide-react';

const COMPARISON_ROWS = [
  {
    aspect: 'Triage Method',
    legacy: 'Manual keyword tagging and department forwarding',
    resolve: 'Semantic Gemini embeddings detect cross-district similarity automatically',
  },
  {
    aspect: 'Failure Visibility',
    legacy: 'Symptoms treated individually; systemic root causes remain hidden',
    resolve: 'Clustered complaints synthesized into causal chains and asset-level causes',
  },
  {
    aspect: 'Repeat Prevention',
    legacy: 'Same pipe leak, feeder trip, or pothole reported dozens of times',
    resolve: 'CAPA prevention playbooks tracked through implementation and repeat-rate drop',
  },
  {
    aspect: 'Leadership Reporting',
    legacy: 'Static monthly spreadsheets lacking operational context',
    resolve: 'Live Recharts telemetry and grounded natural-language Q&A over live records',
  },
];

export function ProblemSection() {
  return (
    <section id="problem" className="border-t border-[#E5E7EB] bg-[#F6F7FA] py-20 sm:py-28">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="max-w-2xl mb-14">
          <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5252D4] mb-4">
            02 / Problem Statement
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#11131B] leading-[1.12] tracking-tight">
            Closing individual tickets never stops recurring failures.
          </h2>
          <p className="text-base text-[#525866] mt-4 leading-relaxed">
            When departments measure speed-to-close instead of root-cause elimination, repeat grievances consume up to 60% of operational capacity.
          </p>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-12 border-b border-[#E5E7EB] bg-[#FAFAFC] px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            <div className="md:col-span-3">Operational Dimension</div>
            <div className="md:col-span-4 mt-1 md:mt-0">Symptom-Only Portals</div>
            <div className="md:col-span-5 mt-1 md:mt-0 text-[#5252D4]">With ResolveAI Intelligence</div>
          </div>

          <div className="divide-y divide-[#E5E7EB]">
            {COMPARISON_ROWS.map((row) => (
              <div
                key={row.aspect}
                className="grid grid-cols-1 md:grid-cols-12 gap-4 px-6 py-5 items-start"
              >
                <div className="md:col-span-3 text-sm font-semibold text-[#11131B]">
                  {row.aspect}
                </div>
                <div className="md:col-span-4 text-sm text-[#64748B] leading-relaxed">
                  {row.legacy}
                </div>
                <div className="md:col-span-5 flex items-start gap-2.5 text-sm font-medium text-[#11131B] leading-relaxed">
                  <ArrowRight className="w-4 h-4 text-[#5252D4] mt-0.5 shrink-0" />
                  <span>{row.resolve}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
