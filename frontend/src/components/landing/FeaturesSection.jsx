import {
  Activity,
  GitBranch,
  Layers,
  MessageSquareText,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';

const FEATURES = [
  {
    icon: Layers,
    title: 'Semantic Repeat Detection',
    description:
      'Every new grievance is embedded via Gemini and compared against historical records to flag repeat occurrences immediately.',
  },
  {
    icon: GitBranch,
    title: 'Root-Cause Causal Chains',
    description:
      'Clusters similar complaints across neighborhoods and synthesizes structured multi-step root cause explanations.',
  },
  {
    icon: MessageSquareText,
    title: 'Grounded AI Intelligence',
    description:
      'Ask operational questions in plain English and receive concise answers citing exact RS-tracking records in Supabase.',
  },
  {
    icon: ShieldCheck,
    title: 'CAPA Prevention Center',
    description:
      'Convert diagnosed root causes into assigned preventive playbooks with verifiable checklists and reduction targets.',
  },
  {
    icon: Activity,
    title: 'Department & Regional Trends',
    description:
      'Track resolution rates, repeat complaint spikes, and department bottlenecks with crisp, distraction-free Recharts views.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Transparent Citizen Tracking',
    description:
      'Clean submission portal issues instant tracking codes so citizens follow resolution and systemic remediation live.',
  },
];

export function FeaturesSection() {
  return (
    <section id="features" className="border-t border-[#E5E7EB] bg-white py-20 sm:py-28">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-14">
          <div className="max-w-xl">
            <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5252D4] mb-4">
              03 / Platform Capabilities
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#11131B] leading-[1.12] tracking-tight">
              Designed for clarity, accountability, and long-term fixes.
            </h2>
          </div>
          <p className="text-sm text-[#64748B] max-w-sm">
            Every module connects directly to live Supabase records and structured Gemini outputs.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#E5E7EB]">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="border-r border-b border-[#E5E7EB] p-7 bg-white hover:bg-[#FAFAFC] transition-colors"
              >
                <div className="w-9 h-9 rounded-md bg-[#F6F7FA] border border-[#E5E7EB] flex items-center justify-center mb-5">
                  <Icon className="w-4 h-4 text-[#5252D4]" strokeWidth={2} />
                </div>
                <h3 className="text-base font-semibold text-[#11131B] mb-2">{feat.title}</h3>
                <p className="text-sm text-[#525866] leading-relaxed">{feat.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
