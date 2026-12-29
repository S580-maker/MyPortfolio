import Section from "@/components/ui/Section";
import ProjectGallery from "./ProjectGallery";
import { projects } from "@/data/projects";

export default function Projects() {
  return (
    <Section id="projects" label="Selected work">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p data-reveal className="section-tag font-mono text-xs tracking-[0.16em] text-ink-soft">01 / WORK</p>
          <h2 data-reveal className="mt-3 section-heading font-display text-4xl font-semibold tracking-[-0.03em] md:text-6xl">Work gallery</h2>
        </div>
        <p data-reveal className="max-w-xl text-lg text-ink-soft">
          Live products I have built — starting with Skillflex, my student services marketplace.
        </p>
      </div>

      {projects.length === 0 ? (
        <div data-projects-stage data-fabrication-target data-build-item className="mt-10 overflow-hidden border-y border-line py-8 md:mt-12 md:py-12">
          <div className="grid-bg relative flex min-h-[22rem] items-end overflow-hidden rounded-xl border border-dashed border-line bg-cream p-6 md:min-h-[30rem] md:p-10">
            <div aria-hidden className="absolute inset-x-[10%] top-[13%] bottom-[23%] border border-line/80" />
            <div aria-hidden className="absolute inset-x-[17%] top-[19%] bottom-[29%] border border-line/70" />
            <div aria-hidden className="absolute left-[22%] top-[27%] h-px w-[56%] bg-burnt/70" />
            <div className="relative max-w-lg">
              <p className="font-mono text-[11px] uppercase tracking-[0.17em] text-ink-soft">Work archive · 01</p>
              <h3 className="mt-3 font-display text-2xl font-semibold md:text-3xl">Project stories are being prepared.</h3>
              <p className="mt-3 leading-relaxed text-ink-soft">
                No project details were supplied yet. This space is ready for verified work, screenshots, and technical notes.
              </p>
            </div>
            <span aria-hidden className="absolute right-6 top-6 size-3 rounded-full bg-burnt md:right-10 md:top-10" />
          </div>
        </div>
      ) : (
        <ProjectGallery projects={projects} />
      )}
    </Section>
  );
}
