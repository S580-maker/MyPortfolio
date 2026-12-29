"use client";
import { SKIP_INTRO_EVENT } from "@/lib/constants";

/** Intro overlay: cream workspace, status readout, progress, and an always-visible Skip control. */
export default function IntroHud() {
  return (
    <div data-intro-root>
      <div data-intro-bg aria-hidden className="grid-bg fixed inset-0 z-20 bg-cream" />
      <div data-blueprint aria-hidden className="construction-blueprint">
        <div data-guide-nav className="blueprint-nav">
          <i /><i /><i /><i /><i />
        </div>
        <div className="blueprint-hero">
          <i data-guide-role />
          <i data-guide-heading />
          <i data-guide-heading />
          <i data-guide-heading />
          <i data-guide-description />
          <div className="blueprint-buttons"><i data-guide-button /><i data-guide-button /></div>
        </div>
      </div>
      <div data-intro-hud className="fixed inset-x-5 bottom-6 z-40 flex items-end justify-between gap-4 md:inset-x-10 md:bottom-8">
        <div className="min-w-0 flex-1 max-w-[16rem] sm:max-w-[22rem]">
          <p data-intro-status role="status" aria-live="polite" className="truncate font-mono text-[11px] tracking-[0.18em]">
            WORKSPACE INITIALIZED
          </p>
          <div className="mt-3 h-px w-full bg-line">
            <div data-intro-bar className="h-px origin-left bg-burnt" style={{ transform: "scaleX(0)" }} />
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            document.documentElement.dataset.skipIntroRequested = "true";
            window.dispatchEvent(new Event(SKIP_INTRO_EVENT));
          }}
          className="shrink-0 whitespace-nowrap rounded-full border border-ink bg-cream min-h-12 px-7 py-3.5 text-base font-medium transition-colors hover:bg-ink hover:text-cream"
        >
          Skip intro
        </button>
      </div>
    </div>
  );
}
