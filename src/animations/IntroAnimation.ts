import gsap from "gsap";
import { INTRO_DURATION } from "@/lib/animation-config";
import { INTRO_COMPLETE_EVENT } from "@/lib/constants";
import { animateCursorSwarm, clearCursorSwarm } from "./CursorSwarm";
import { typewrite, restoreTypewriter } from "./Typewriter";

interface Options {
  reduced: boolean;
}

/** Builds the semantic hero directly with coordinated DOM motion and blueprint guides. */
export function playIntro({ reduced }: Options) {
  const root = document.querySelector<HTMLElement>("[data-intro-root]");
  const status = document.querySelector<HTMLElement>("[data-intro-status]");
  const bar = document.querySelector<HTMLElement>("[data-intro-bar]");
  const blueprint = document.querySelector<HTMLElement>("[data-blueprint]");
  const header = document.querySelector<HTMLElement>("[data-chrome]");
  const role = document.querySelector<HTMLElement>(".hero-role");
  const headline = gsap.utils.toArray<HTMLElement>("[data-headline-piece]");
  const description = document.querySelector<HTMLElement>("[data-hero-description]");
  const heroHeadline = document.querySelector<HTMLElement>("[data-hero-headline]");
  const actions = document.querySelector<HTMLElement>("[data-hero-cta]");
  const focus = document.querySelector<HTMLElement>("[data-hero-focus]");
  const portrait = document.querySelector<HTMLElement>("[data-hero-portrait-media]");
  const underline = document.querySelector<HTMLElement>("[data-build-underline]");
  const visibleElements = [role, ...headline, heroHeadline, description, actions, focus, portrait, header]
    .filter((element): element is HTMLElement => element !== null);
  const typewriterTargets: HTMLElement[] = [];
  let finished = false;

  const setStatus = (text: string) => {
    if (status) status.textContent = text;
  };
  const finish = () => {
    if (finished) return;
    finished = true;
    clearCursorSwarm();
    typewriterTargets.forEach(restoreTypewriter);
    delete document.documentElement.dataset.skipIntroRequested;
    document.documentElement.classList.remove("js-anim", "intro-active");
    gsap.set(visibleElements, { clearProps: "opacity,transform,visibility,pointerEvents,clipPath" });
    if (underline) gsap.set(underline, { scaleX: 1, clearProps: "transform" });
    if (blueprint) gsap.set(blueprint, { autoAlpha: 0 });
    if (root) root.style.display = "none";
    window.dispatchEvent(new Event(INTRO_COMPLETE_EVENT));
  };

  if (reduced || !root) {
    finish();
    return { skip: finish, kill: () => {} };
  }

  gsap.set(visibleElements, { autoAlpha: 0, y: 22 });
  if (underline) gsap.set(underline, { scaleX: 0, transformOrigin: "left center" });
  if (blueprint) gsap.set(blueprint, { autoAlpha: 1 });
  if (bar) gsap.set(bar, { scaleX: 0, transformOrigin: "left center" });

  const timeline = gsap.timeline({ defaults: { ease: "power3.out" } });
  timeline.timeScale(1.8); // ~5s total instead of 9s
  const install = (
    element: HTMLElement | null,
    at: number,
    duration: number,
    from: gsap.TweenVars,
    to: gsap.TweenVars,
    options: { build?: "swarm" | "type"; typeDuration?: number } = {},
  ) => {
    if (!element) return;
    const isHeadlinePiece = element.matches("[data-headline-piece]");
    const build = options.build ?? "type";
    if (build === "swarm") animateCursorSwarm(timeline, element, at, duration);
    else if (typewrite(element, timeline, at, options.typeDuration ?? duration)) typewriterTargets.push(element);
    if (isHeadlinePiece) {
      timeline.call(() => { element.dataset.fabricationState = "welding"; }, [], at);
      timeline.call(() => { element.dataset.fabricationState = "cool"; }, [], at + duration);
    }
    timeline.fromTo(element, from, { ...to, duration }, at);
  };

  timeline.call(() => setStatus("WORKSPACE INITIALIZED"), [], 0);
  if (bar) timeline.to(bar, { scaleX: 1, duration: INTRO_DURATION, ease: "none" }, 0);
  if (header) {
    timeline.call(() => setStatus("INSTALLING NAVIGATION"), [], 0.8);
    install(header, 1.05, 0.55, { autoAlpha: 0, y: -18 }, {
      autoAlpha: 1,
      y: 0,
      clearProps: "transform",
    });
    timeline.to("[data-guide-nav]", { autoAlpha: 0, duration: 0.22 }, 1.3);
  }

  timeline.call(() => setStatus("ASSEMBLING TYPOGRAPHY"), [], 1.75);
  headline.forEach((piece, index) => {
    const at = 2.45 + index * 1.55;
    install(piece, at, 0.5, {
      autoAlpha: 0,
      y: 5,
      rotateX: -8,
    }, {
      autoAlpha: 1,
      y: 0,
      rotateX: 0,
      clearProps: "transform",
    }, { typeDuration: 0.6 });
    const guide = document.querySelectorAll<HTMLElement>("[data-guide-heading]")[index];
    if (guide) timeline.to(guide, { autoAlpha: 0, duration: 0.2 }, at + 0.12);
  });

  if (portrait) {
    const portraitMedia = portrait.querySelector<HTMLImageElement>("img") ?? portrait;
    animateCursorSwarm(timeline, portraitMedia, 1.35, 2.2);
    timeline.fromTo(portrait, { autoAlpha: 0, y: 18, scale: 0.98 }, {
      autoAlpha: 1,
      y: 0,
      scale: 1,
      duration: 0.7,
      clearProps: "opacity,visibility,transform",
    }, 1.4);
    timeline.fromTo(portrait, { clipPath: "inset(0 0 100% 0)" }, {
      clipPath: "inset(0 0 0% 0)",
      duration: 2.2,
      ease: "none",
      clearProps: "clipPath",
    }, 1.35);
  }

  timeline.call(() => setStatus("GENERATING BURNT-ORANGE ACCENT"), [], 5.25);
  if (underline) {
    animateCursorSwarm(timeline, underline, 5.38, 0.48);
    timeline.fromTo(underline, { scaleX: 0 }, {
      scaleX: 1,
      duration: 0.48,
      ease: "power2.out",
    }, 5.38);
  }

  timeline.call(() => setStatus("INSTALLING DESCRIPTION"), [], 5.85);
  install(description, 6.02, 0.52, {
    autoAlpha: 0,
    y: 20,
  }, {
    autoAlpha: 1,
    y: 0,
    clearProps: "transform",
  }, { typeDuration: 1.5 });
  timeline.to("[data-guide-description]", { autoAlpha: 0, duration: 0.18 }, 6.12);

  install(heroHeadline, 6.62, 0.45, { autoAlpha: 0, y: 14 }, {
    autoAlpha: 1,
    y: 0,
    clearProps: "transform",
  }, { typeDuration: 1.2 });

  timeline.call(() => setStatus("ASSEMBLING ACTION CONTROLS"), [], 6.9);
  if (actions) {
    animateCursorSwarm(timeline, actions, 7.08, 0.4);
    timeline.fromTo(actions, { autoAlpha: 0, y: 18 }, {
      autoAlpha: 1,
      y: 0,
      duration: 0.4,
      clearProps: "transform",
    }, 7.08);
    timeline.fromTo(Array.from(actions.children), { y: 10, scale: 0.97 }, {
      y: 0,
      scale: 1,
      duration: 0.36,
      stagger: 0.1,
      clearProps: "transform",
    }, 7.11);
  }
  timeline.to(".blueprint-buttons", { autoAlpha: 0, duration: 0.2 }, 7.18);

  timeline.call(() => setStatus("FINAL INSPECTION"), [], 7.55);
  install(role, 7.68, 0.34, { autoAlpha: 0, y: 14 }, {
    autoAlpha: 1,
    y: 0,
    clearProps: "transform",
  }, { typeDuration: 0.7 });
  install(focus, 8.25, 0.38, { autoAlpha: 0, y: 14 }, {
    autoAlpha: 1,
    y: 0,
    clearProps: "transform",
  });
  if (blueprint) timeline.to(blueprint, { autoAlpha: 0, duration: 0.42 }, 8.55);
  timeline.call(() => setStatus("HERO CONSTRUCTION COMPLETE"), [], 8.75);
  timeline.to(root, { autoAlpha: 0, duration: 0.3, ease: "none" }, INTRO_DURATION - 0.3);
  timeline.call(finish, [], INTRO_DURATION);

  return {
    skip: () => {
      timeline.progress(1);
      finish();
    },
    kill: () => {
      timeline.kill();
      finish();
    },
  };
}
