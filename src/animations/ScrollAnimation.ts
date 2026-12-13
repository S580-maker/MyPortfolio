import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { INTRO_COMPLETE_EVENT } from "@/lib/constants";
import { clearCursorSwarm } from "./CursorSwarm";
import { constructSection } from "./ConstructionController";

/** Install each section once through a shared timeline; scrolling remains fully native. */
export function initScrollAnimations(reduced: boolean) {
  gsap.registerPlugin(ScrollTrigger);
  const pending = new Map<string, HTMLElement>();
  const triggers: ScrollTrigger[] = [];
  const builtSections = new Set<string>();
  let activeTimeline: gsap.core.Timeline | null = null;
  let mounted = true;

  const build = (section: HTMLElement, id: string) => {
    if (builtSections.has(id)) return;
    if (activeTimeline?.isActive()) activeTimeline.progress(1);
    builtSections.add(id);
    activeTimeline = constructSection(section, id, reduced);
  };

  const flushPending = () => {
    const queued = Array.from(pending.entries());
    pending.clear();
    queued.forEach(([id, section]) => build(section, id));
  };

  const ctx = gsap.context(() => {
    const sections = gsap.utils.toArray<HTMLElement>("[data-build-section]:not(#hero)");
    sections.forEach((section) => {
      const id = section.dataset.buildSection;
      if (!id) return;
      triggers.push(ScrollTrigger.create({
        trigger: section,
        start: "top 62%",
        onEnter: () => {
          if (document.documentElement.classList.contains("js-anim")) pending.set(id, section);
          else build(section, id);
        },
        onEnterBack: () => {
          if (document.documentElement.classList.contains("js-anim")) pending.set(id, section);
          else build(section, id);
        },
      }));
    });
  });

  window.addEventListener(INTRO_COMPLETE_EVENT, flushPending);
  document.fonts?.ready.then(() => {
    if (mounted) ScrollTrigger.refresh();
  });

  return () => {
    mounted = false;
    window.removeEventListener(INTRO_COMPLETE_EVENT, flushPending);
    triggers.forEach((trigger) => trigger.kill());
    activeTimeline?.kill();
    clearCursorSwarm();
    ctx.revert();
  };
}
