import Image from "next/image";
import Section from "@/components/ui/Section";
import Button from "@/components/ui/Button";
import { site } from "@/data/site";

export default function Hero() {
  return (
    <Section id="hero" label="Introduction" className="overflow-hidden [&>div]:py-0">
      <div aria-hidden className="grid-bg pointer-events-none absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,black_30%,transparent)]" />
      <div className="mx-auto w-full">
        <div className="hero-stage relative mx-auto mt-16 w-full max-w-[84rem]">
          <figure data-hero className="hero-portrait relative mx-auto h-full w-full">
            <h1 aria-label={site.name} className="hero-outline-word">
              <span data-headline-piece>{site.name.split(" ")[0]}</span>
              <span data-headline-piece>{site.name.split(" ").slice(1).join(" ")}</span>
            </h1>
            <span
              data-hero-visual
              data-hero-portrait-media
              className="hero-portrait-media absolute inset-x-0 bottom-0 z-10 mx-auto w-fit max-w-[min(88vw,44rem)]"
            >
              <Image
                src="/images/profile.png"
                alt="Portrait of the portfolio owner"
                width={805}
                height={768}
                sizes="(max-width: 639px) 90vw, (max-width: 1023px) 70vw, 42rem"
                preload
                className="hero-portrait-image relative mx-auto h-[min(68svh,44rem)] w-auto max-w-full object-contain object-bottom"
              />
            </span>
          </figure>
        </div>
        <div className="relative z-10 mx-auto grid max-w-5xl gap-x-12 gap-y-5 px-2 pb-8 pt-2 sm:grid-cols-[1.1fr_.9fr] sm:items-end md:pb-12">
          <div>
            <p data-hero className="hero-role mb-3 font-mono text-[11px] leading-relaxed tracking-[0.12em] text-ink-soft uppercase">
              {site.role}
            </p>
            <p data-hero data-hero-headline className="hero-headline mb-4 font-display text-xl font-medium tracking-[-0.02em] text-ink md:text-2xl">{site.hero.headline}</p>
            <p data-hero data-hero-description className="max-w-2xl text-balance text-sm leading-relaxed text-ink-soft md:text-base">{site.hero.description}</p>
          </div>
          <div className="flex flex-col items-start gap-4 sm:items-end">
            <div data-hero data-hero-cta data-hero-actions className="grid grid-cols-2 gap-2 sm:justify-items-end">
              <Button href="#projects">Explore my work</Button>
              <Button href="#toolkit" variant="ghost">My skills</Button>
              <Button href={site.links.cv} variant="ghost">Download CV</Button>
              <Button href="#contact" variant="ghost">Contact</Button>
            </div>
            <p data-hero data-hero-focus className="flex items-center gap-3 font-mono text-xs text-ink-soft">
              <span aria-hidden className="lb-pulse size-2 rounded-full bg-burnt" />
              <span><span className="text-ink">Current focus:</span> {site.currentFocus}</span>
            </p>
          </div>
        </div>
      </div>
    </Section>
  );
}
