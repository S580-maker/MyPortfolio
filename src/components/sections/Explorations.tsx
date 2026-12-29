import Section from "@/components/ui/Section";
import { explorations } from "@/data/explorations";

export default function Explorations() {
  return (
    <Section id="explorations" label="Current explorations">
      <p data-reveal className="section-tag font-mono text-xs tracking-[0.16em] text-ink-soft">05 / OPEN QUESTIONS</p>
      <div className="mt-3 grid gap-6 md:grid-cols-[1.2fr_.8fr] md:items-end">
        <h2 data-reveal className="section-heading font-display text-[clamp(2rem,4.2vw,3rem)] font-semibold leading-[1.05] tracking-[-0.03em]">Current explorations</h2>
        <p data-reveal className="max-w-xl leading-relaxed text-ink-soft">
          Areas I&apos;m exploring, distinct from the backend work I ship today. These diagrams are study maps, not shipped systems.
        </p>
      </div>
      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        {explorations.map((item, index) => (
          <article key={item.title} data-build-item className="flex h-full flex-col border-t border-line bg-sand/20 px-1 py-6 md:px-4 md:py-8">
            <div className="flex items-center justify-between gap-4">
              <span className="font-mono text-[11px] tracking-[0.16em] text-ink-soft">{item.tag}</span>
              <span className="font-mono text-xs text-burnt">0{index + 1}</span>
            </div>
            <h3 className="mt-5 font-display text-2xl font-semibold">{item.title}</h3>
            <p className="mt-2 max-w-[54ch] leading-relaxed text-ink-soft">{item.note}</p>
            <p className="mt-auto pt-7 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-soft">Conceptual flow</p>
            <ol className="mt-3 flex flex-wrap items-center gap-y-2" aria-label={`${item.title} conceptual flow`}>
              {item.flow.map((step, stepIndex) => (
                <li key={step} className="flex items-center">
                  <span className="border-b border-line px-2 py-2 font-mono text-xs transition-colors hover:border-burnt hover:text-ink">{step}</span>
                  {stepIndex < item.flow.length - 1 && <span aria-hidden className="mx-2 h-px w-5 bg-burnt" />}
                </li>
              ))}
            </ol>
          </article>
        ))}
      </div>
    </Section>
  );
}
