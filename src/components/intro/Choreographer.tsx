"use client";
import { useEffect } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { INTRO_COMPLETE_EVENT, SKIP_INTRO_EVENT } from "@/lib/constants";

/** Renders nothing. Loads GSAP lazily, then wires the intro and scroll choreography. */
export default function Choreographer() {
  const reduced = useReducedMotion();

  useEffect(() => {
    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
    window.scrollTo(0, 0);

    let cancelled = false;
    let intro: { skip: () => void; kill: () => void } | null = null;
    let stopScroll = () => {};
    let skipRequested = false;
    const skip = () => {
      window.removeEventListener("scroll", requestSkip);
      if (intro) intro.skip();
      else skipRequested = true;
    };
    const requestSkip = () => {
      if (Math.abs(window.scrollY) <= 8 && Math.abs(window.scrollX) <= 8) return;
      skip();
    };

    window.addEventListener("scroll", requestSkip, { passive: true });
    window.addEventListener(SKIP_INTRO_EVENT, skip);

    (async () => {
      const [{ playIntro }, { initScrollAnimations }] = await Promise.all([
        import("@/animations/IntroAnimation"),
        import("@/animations/ScrollAnimation"),
      ]);
      if (cancelled) return;
      stopScroll = initScrollAnimations(reduced);
      intro = playIntro({ reduced });
      if (skipRequested || document.documentElement.dataset.skipIntroRequested === "true") {
        intro.skip();
      }
    })().catch(() => {
      // Animation code failed to load: reveal everything and hand control to the page.
      document.documentElement.classList.remove("js-anim", "intro-active");
      document.querySelector<HTMLElement>("[data-intro-root]")?.remove();
      window.dispatchEvent(new Event(INTRO_COMPLETE_EVENT));
    });

    return () => {
      cancelled = true;
      window.removeEventListener("scroll", requestSkip);
      window.removeEventListener(SKIP_INTRO_EVENT, skip);
      intro?.kill();
      stopScroll();
    };
  }, [reduced]);

  return null;
}
