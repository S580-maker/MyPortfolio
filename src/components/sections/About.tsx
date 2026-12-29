import Image from "next/image";
import Section from "@/components/ui/Section";
import { site } from "@/data/site";

export default function About() {
  const { paragraphs, focus } = site.about;
  return (
    <Section id="about" label="About me">
      <p data-reveal className="section-tag font-mono text-xs tracking-[0.16em] text-ink-soft">03 / ABOUT</p>
      <h2 data-reveal className="mt-3 max-w-4xl section-heading font-display text-[clamp(2rem,5vw,3.5rem)] font-semibold leading-[1.05] tracking-[-0.03em]">
        {site.about.headline}
      </h2>
      <div className="mt-10 grid gap-8 md:grid-cols-[minmax(12rem,.55fr)_1.45fr] md:gap-12">
        <div data-reveal className="flex items-start gap-4">
          <div className="relative size-20 shrink-0 overflow-hidden rounded-full border border-line bg-sand md:size-24">
            <Image
              src="/images/profile.png"
              alt="Portrait of the portfolio owner"
              fill
              sizes="96px"
              className="object-cover object-[50%_25%]"
            />
          </div>
          <div className="pt-2">
            <p className="font-display font-semibold">{site.name}</p>
            <p className="mt-1 max-w-[24ch] text-sm leading-relaxed text-ink-soft">Backend / Full-Stack Developer · Exploring cloud &amp; DevOps</p>
          </div>
        </div>
        <div className="relative">
          <div className="space-y-4 text-base leading-relaxed text-ink-soft md:text-lg">
            {paragraphs.map((paragraph) => <p key={paragraph} data-reveal>{paragraph}</p>)}
          </div>
          <div data-about-pillars className="mt-7 grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {focus.map((item, index) => (
              <article key={item.title} data-reveal className="border-t border-line pt-4">
                <p className="font-mono text-[10px] text-ink-soft">{index === 0 ? "01 / BUILDING" : "02 / EXPLORING"}</p>
                <h3 className="mt-3 font-display font-semibold">{item.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">{item.body}</p>
              </article>
            ))}
          </div>
          <div data-reveal className="mt-7 flex flex-wrap items-baseline gap-x-5 gap-y-2 border-t border-line pt-4">
            <p className="font-mono text-[9px] text-ink-soft">CURRENT FOCUS</p>
            <p className="font-display text-sm font-semibold">{site.currentFocus}</p>
          </div>
        </div>
      </div>
    </Section>
  );
}
