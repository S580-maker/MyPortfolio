import gsap from "gsap";
import { animateCursorSwarm } from "./CursorSwarm";
import { typewrite } from "./Typewriter";

const constructedSections = new WeakSet<HTMLElement>();
const TYPE_SELECTOR = 'h1, h2, h3, h4, [class*="font-semibold"], [class*="font-bold"]';
const SWARM_FRAME_SELECTOR = 'article, [data-card], [data-projects-stage], [data-fabrication-target]';

function typeDurationFor(element: HTMLElement) {
  return Math.min(1.7, Math.max(0.45, (element.textContent || "").trim().length * 0.03));
}

function completeSection(section: HTMLElement) {
  section.dataset.buildComplete = "true";
  section.querySelectorAll<HTMLElement>("[data-node]").forEach((node) => node.classList.add("is-installed"));
  section.querySelector<HTMLElement>("[data-ready]")?.classList.add("is-on");
}

/** Reveals real section content in a coordinated, one-time DOM construction pass. */
export function constructSection(section: HTMLElement, _id: string, reduced: boolean) {
  if (constructedSections.has(section)) return null;

  const items = Array.from(section.querySelectorAll<HTMLElement>("[data-build-item], [data-reveal], [data-card]"));
  const uniqueItems = Array.from(new Set(items));

  if (reduced) {
    gsap.set(uniqueItems, { clearProps: "opacity,visibility,transform,clipPath" });
    completeSection(section);
    constructedSections.add(section);
    return null;
  }

  constructedSections.add(section);
  const start = 0.24;
  const gap = Math.min(0.38, 1.5 / Math.max(uniqueItems.length, 1));
  const timeline = gsap.timeline({
    onComplete: () => {
      completeSection(section);
    },
  });

  const typed = new Set<HTMLElement>();
  const typeTargetsFor = (item: HTMLElement) => {
    if (item.matches("h1, h2, h3, h4")) return [item];
    return Array.from(item.querySelectorAll<HTMLElement>(TYPE_SELECTOR)).filter((el) =>
      el.children.length === 0 && !el.closest("a, button, [data-interactive]"),
    );
  };

  uniqueItems.forEach((item, index) => {
    const at = start + index * gap;
    const isHeading = item.matches("h1, h2, h3, h4");
    if (item.matches(SWARM_FRAME_SELECTOR)) animateCursorSwarm(timeline, item, at, 0.44);
    timeline.fromTo(item, {
      autoAlpha: 0,
      ...(isHeading ? {} : { clipPath: "inset(0 0 100% 0)" }),
      y: 18,
      scale: item.matches("[data-card]") ? 0.99 : 1,
      transformOrigin: "50% 50%",
    }, {
      autoAlpha: 1,
      ...(isHeading ? {} : { clipPath: "inset(0 0 0% 0)" }),
      y: 0,
      scale: 1,
      duration: 0.44,
      ease: "power3.out",
      clearProps: "opacity,visibility,transform,clipPath",
    }, at);

    typeTargetsFor(item).forEach((target, targetIndex) => {
      if (typed.has(target)) return;
      typed.add(target);
      typewrite(target, timeline, at + (isHeading ? 0 : 0.1) + targetIndex * 0.07, typeDurationFor(target));
    });

    if (item.matches("li")) {
      const node = item.querySelector<HTMLElement>("[data-node]");
      if (node) {
        timeline.fromTo(node, { scale: 0.65, backgroundColor: "#F3EEE3" }, {
          scale: 1,
          backgroundColor: "#D9541E",
          duration: 0.3,
          ease: "back.out(1.7)",
          clearProps: "transform,backgroundColor",
        }, at + 0.18);
        timeline.call(() => node.classList.add("is-installed"), [], at + 0.32);
      }
    }
  });

  const images = section.querySelectorAll<HTMLImageElement>("img");
  images.forEach((image, index) => {
    const at = start + index * gap + 0.12;
    animateCursorSwarm(timeline, image, at, 0.5);
    timeline.fromTo(image, { clipPath: "inset(0 100% 0 0)" }, {
      clipPath: "inset(0 0 0 0)",
      duration: 0.5,
      ease: "power2.out",
      clearProps: "clipPath",
    }, at);
  });

  const horizontalRules = section.querySelectorAll<HTMLElement>(
    "[data-about-line], [data-toolkit-rule], [data-outline-edge]",
  );
  if (horizontalRules.length) {
    Array.from(horizontalRules).forEach((rule, index) => {
      animateCursorSwarm(timeline, rule, start + index * 0.1, 0.56);
    });
    timeline.fromTo(horizontalRules, { scaleX: 0, transformOrigin: "left center" }, {
      scaleX: 1,
      duration: 0.56,
      stagger: 0.1,
      ease: "power2.out",
      clearProps: "transform",
    }, start);
  }

  if (section.id === "journey") {
    const connector = section.querySelector<HTMLElement>("[data-journey-line]");
    if (connector) {
      const connectorDuration = Math.max(0.85, uniqueItems.length * gap);
      animateCursorSwarm(timeline, connector, start, connectorDuration);
      timeline.fromTo(connector, { scaleY: 0, transformOrigin: "top center" }, {
        scaleY: 1,
        duration: connectorDuration,
        ease: "power1.inOut",
        clearProps: "transform",
      }, start);
    }
  }

  const outlineNodes = section.querySelectorAll<HTMLElement>("[data-outline-node]");
  if (outlineNodes.length) {
    outlineNodes.forEach((node, index) => {
      animateCursorSwarm(timeline, node, start + 0.12 + index * 0.08, 0.36);
    });
    timeline.fromTo(outlineNodes, { autoAlpha: 0, y: 8, scale: 0.94 }, {
      autoAlpha: 1,
      y: 0,
      scale: 1,
      duration: 0.36,
      stagger: 0.08,
      clearProps: "opacity,visibility,transform",
    }, start + 0.12);
  }

  return timeline;
}
