import Image from "next/image";
import Section from "@/components/ui/Section";
import { awards } from "@/data/awards";

export default function Awards() {
  return (
    <Section id="awards" label="Awards and achievements">
      <p className="font-mono text-xs tracking-[0.16em] text-ink-soft">05 / RECOGNITION</p>
      <h2 data-reveal className="mt-3 font-display text-4xl font-semibold tracking-[-0.03em] md:text-6xl">Awards & recognition</h2>
      <p data-reveal className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-soft">
        Recognition belongs here only when it can be supported by a real award or certificate.
      </p>
      {awards.length === 0 ? (
        <div data-build-item className="mt-8 grid gap-4 border-y border-line py-6 md:grid-cols-[5rem_1fr_auto] md:items-center md:gap-8">
          <span aria-hidden className="font-display text-5xl font-medium tracking-[-0.06em] text-burnt">00</span>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-ink-soft">Evidence-first archive</p>
            <h3 className="mt-2 font-display text-xl font-semibold">No awards supplied.</h3>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
              This area will hold verified recognition, issuing organizations, and supporting evidence when available.
            </p>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-soft md:justify-self-end">Verified records only</span>
        </div>
      ) : (
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {awards.map((award, index) => (
            <article key={award.id} data-build-item className={`overflow-hidden border-t border-line bg-sand/25 ${index % 2 ? "md:mt-12" : ""}`}>
              {award.image && (
                <div className="relative aspect-[16/9] border-b border-line">
                  <Image src={award.image.src} alt={award.image.alt} fill sizes="(max-width: 768px) 90vw, 45vw" unoptimized className="object-cover" />
                </div>
              )}
              <div className="p-6">
                <p className="font-mono text-[11px] text-ink-soft">{award.organization}{award.date ? ` · ${award.date}` : ""}</p>
                <h3 className="mt-3 font-display text-2xl font-semibold">{award.title}</h3>
                <p className="mt-2 leading-relaxed text-ink-soft">{award.description}</p>
              </div>
            </article>
          ))}
        </div>
      )}
    </Section>
  );
}
