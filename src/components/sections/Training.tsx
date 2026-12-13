import Image from "next/image";
import Section from "@/components/ui/Section";
import { training as trainingEntries } from "@/data/training";

export default function Training() {
  return (
    <Section id="training" label="Training and experience">
      <p className="font-mono text-xs tracking-[0.16em] text-ink-soft">06 / DEVELOPMENT</p>
      <h2 data-reveal className="mt-3 font-display text-4xl font-semibold tracking-[-0.03em] md:text-6xl">Training & experience</h2>
      <p data-reveal className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-soft">
        Verified programs and work history will be presented here without overstating what each involved.
      </p>
      {trainingEntries.length === 0 ? (
        <div data-build-item className="mt-8 flex flex-col gap-3 border-y border-line py-5 md:flex-row md:items-baseline md:justify-between">
          <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-ink-soft">Learning record · 00</p>
          <p className="max-w-2xl font-display text-base font-medium leading-relaxed md:text-lg">
            No training, certificates, or employment records have been supplied for publication.
          </p>
        </div>
      ) : (
        <ol className="mt-10 space-y-6">
          {trainingEntries.map((entry, index) => (
            <li key={entry.id} data-build-item>
              <article className={`grid overflow-hidden border-y border-line bg-sand/25 md:grid-cols-2 ${index % 2 ? "md:[&>*:first-child]:order-2" : ""}`}>
                <div className="relative min-h-56 bg-cream">
                  {entry.image ? (
                    <Image src={entry.image.src} alt={entry.image.alt} fill sizes="(max-width: 768px) 90vw, 45vw" unoptimized className="object-cover" />
                  ) : (
                    <div className="grid-bg flex min-h-56 items-end p-6">
                      <span className="font-mono text-[11px] text-ink-soft">SUPPORTING IMAGE NOT PROVIDED</span>
                    </div>
                  )}
                </div>
                <div className="flex flex-col justify-center p-6 md:p-9">
                  <p className="font-mono text-[11px] text-ink-soft">{entry.organization}{entry.date ? ` · ${entry.date}` : ""}</p>
                  <h3 className="mt-3 font-display text-2xl font-semibold">{entry.name}</h3>
                  <p className="mt-3 leading-relaxed text-ink-soft">{entry.description}</p>
                  {entry.skills.length > 0 && <ul className="mt-5 flex flex-wrap gap-2">{entry.skills.map((skill) => <li key={skill} className="rounded-md border border-line bg-cream px-2.5 py-1 font-mono text-[11px]">{skill}</li>)}</ul>}
                  {entry.credentialUrl && <a className="mt-5 inline-flex w-fit underline underline-offset-4" href={entry.credentialUrl} target="_blank" rel="noopener noreferrer">View credential</a>}
                </div>
              </article>
            </li>
          ))}
        </ol>
      )}
    </Section>
  );
}
