import Section from "@/components/ui/Section";
import StatusBadge from "@/components/ui/StatusBadge";
import { journey } from "@/data/journey";

export default function Journey() {
  return (
    <Section id="journey" label="Engineering journey">
      <p data-reveal className="section-tag font-mono text-xs tracking-[0.16em] text-ink-soft">04 / JOURNEY</p>
      <h2 data-build-item className="mt-3 section-heading font-display text-[clamp(2rem,5vw,3.5rem)] font-semibold leading-[1.05] tracking-[-0.03em]">Engineering journey</h2>
      <p data-build-item className="mt-4 max-w-2xl text-lg text-ink-soft">
        What I build today, what I am exploring, and where I am heading — kept separate on purpose.
      </p>
      <ol data-journey-list className="relative mt-10 ml-3 grid gap-x-12 gap-y-10 md:ml-0 md:grid-cols-2">
        <span aria-hidden className="absolute -left-px top-2 bottom-2 w-px bg-line md:hidden" />
        <span aria-hidden data-journey-line className="absolute -left-px top-2 bottom-2 w-px origin-top bg-burnt md:hidden" />
        {journey.map((step, i) => (
          <li key={step.title} data-build-item className="relative border-t border-line pt-6 pl-10 md:pl-8">
            <span
              data-node
              aria-hidden
              className={`absolute -left-[7px] top-[1.8rem] size-3.5 md:left-0 rounded-full border-2 bg-cream transition-colors duration-500 ${step.status === "ahead" ? "border-dashed border-ink-soft" : "border-ink"}`}
            />
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-xs text-ink-soft">Stage {i + 1}</span>
              <StatusBadge level={step.status} />
            </div>
            <h3 className="mt-3 font-display text-2xl font-semibold tracking-tight md:text-3xl">{step.title}</h3>
            <p className="mt-2 max-w-[56ch] text-ink-soft">{step.body}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}
