export function AboutSection() {
  return (
    <section id="about" className="border-t border-[#E5E7EB] bg-white py-20 sm:py-28">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          <div className="lg:col-span-5">
            <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5252D4] mb-4">
              01 / About ResolveAI
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#11131B] leading-[1.12] tracking-tight">
              Built to turn ticket noise into structural clarity.
            </h2>
          </div>

          <div className="lg:col-span-7 space-y-6 text-[16px] text-[#4B5563] leading-relaxed">
            <p>
              Most grievance desks operate as closed ticket queues: a citizen or customer reports a disruption, an operator resolves the surface issue, and the ticket closes. Weeks later, the same complaint reappears three blocks away.
            </p>
            <p>
              ResolveAI introduces a root-cause intelligence layer on top of grievance operations. By embedding incoming complaints into semantic clusters and synthesizing causal chains with the Gemini API, teams identify the underlying systemic failure before repeat complaints multiply.
            </p>

            <div className="pt-4 grid grid-cols-3 gap-6 border-t border-[#E5E7EB]">
              <div>
                <div className="text-2xl sm:text-3xl font-bold text-[#11131B] tabular-nums">100%</div>
                <div className="text-xs text-[#64748B] mt-1">Evidence-grounded AI</div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold text-[#11131B] tabular-nums">4-Stage</div>
                <div className="text-xs text-[#64748B] mt-1">CAPA prevention loop</div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold text-[#5252D4] tabular-nums">Zero</div>
                <div className="text-xs text-[#64748B] mt-1">Blind ticket triage</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
