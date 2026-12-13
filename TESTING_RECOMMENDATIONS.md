# Testing Recommendations — Stephen Obodai Portfolio

**Date:** 2026-12-11 · Companion to `TECHNICAL_AUDIT.md` / `PERFORMANCE_REVIEW.md`

**Current state: zero automated tests.** No test runner, no test files, no CI. For a portfolio whose entire value is a choreographed first impression, the highest-risk code paths are exactly the ones with no coverage: the intro state machine, the robot controller, and the scroll choreography. This document proposes a pragmatic, right-sized test strategy — not enterprise coverage.

---

## 1. Test Strategy Overview

| Layer | Tool | Scope | Priority |
|---|---|---|---|
| Unit | Vitest | `RobotController`, `damp`, pose blending math, data files | **High** |
| Component | Vitest + React Testing Library | `Navigation`, `IntroHud`, `ReplayIntro`, fallback paths | Medium |
| E2E | Playwright | Intro play/skip/replay, scroll choreography, reduced-motion, WebGL-off fallback | **High** |
| Visual | Playwright screenshots | Robot pose per mode, intro frames, responsive breakpoints | Medium |
| Perf | Lighthouse CI | Bundle size budget, LCP/CLS regression | Medium |

Rationale: the DOM/React layer is thin and mostly static — unit-testing it has low ROI. The **robot state machine** is a genuine state machine with timing logic (`tick()`, `idleTimer`, mode transitions) and the **intro/scroll choreography** is timing-sensitive imperative code — those are where bugs hide (two were already found in audit: stale `RobotStatus`, `LOOK_AROUND` dead-end, skip-event race).

---

## 2. Unit Tests — Vitest

Add `vitest` as a devDependency. No jsdom needed for controller tests (pure TS). Suggested file: `src/robot/RobotController.test.ts`.

### 2.1 RobotController state machine

```ts
import { describe, it, expect, beforeEach } from "vitest";
import { robot } from "./RobotController";

beforeEach(() => { /* reset via a test-only reset() or fresh import */ });

describe("RobotController", () => {
  it("boot() sets mode BOOT and notifies subscribers", () => {
    const seen: string[] = [];
    const unsub = robot.subscribe(() => seen.push(robot.getMode()));
    robot.boot();
    unsub();
    expect(robot.getMode()).toBe("BOOT");
    expect(seen).toContain("BOOT");
  });

  it("tick() transitions BOOT -> sectionMode once eye powers up", () => {
    robot.boot();
    robot.applySection("hero", "IDLE"); // sets sectionMode without leaving BOOT? verify semantics
    // drive eye to 1 via repeated tick
    for (let i = 0; i < 200; i++) robot.tick(0.016);
    expect(robot.getMode()).toBe("IDLE");
  });

  it("CELEBRATE returns to sectionMode after idleTimer expires", () => {
    robot.applySection("contact", "CELEBRATE");
    for (let i = 0; i < 200; i++) robot.tick(0.016);
    expect(robot.getMode()).toBe("CELEBRATE"); // until timer decays
  });

  it("LOOK_AROUND eventually exits to sectionMode", () => {
    robot.look(0.5);
    for (let i = 0; i < 200; i++) robot.tick(0.016);
    expect(robot.getMode()).not.toBe("LOOK_AROUND"); // FAILS today — documents audit finding H2
  });

  it("mode changes inside tick() notify subscribers", () => {
    // FAILS today — documents audit finding H1
    const seen: string[] = [];
    robot.subscribe(() => seen.push(robot.getMode()));
    robot.boot();
    for (let i = 0; i < 200; i++) robot.tick(0.016);
    expect(seen).toContain("IDLE");
  });

  it("setSection ignores unknown section ids", () => {
    const before = robot.getMode();
    robot.setSection("nonexistent");
    expect(robot.getMode()).toBe(before);
  });

  it("setProgress only affects projects section beyond 0.75", () => {
    robot.setProgress("projects", 0.9);
    expect(robot.sectionMode /* expose or observe via mode after transition */).toBe("BUILD");
  });
});
```

Note: `robot` is a module singleton — either add a `robot.reset()` method (recommended anyway for testability) or use `vi.resetModules()` + dynamic `await import()` per test.

### 2.2 Pure helpers

- `damp(value, target, lambda, dt)`: converges toward target, exact at dt=0 stays put, never overshoots for positive lambda.
- `POSES`/`POSE_KEYS` consistency: every pose has all keys; `POSE_KEYS` covers all `Pose` fields (a type-level test: `satisfies` or a runtime `Object.keys` check).
- `SECTION_TARGETS` covers every `data-robot-section` id rendered by `Section` — a test that imports `NAV_ITEMS`-adjacent constants and the section ids would catch the class of bug where a new section is added without a robot target (currently `setSection` silently no-ops).

### 2.3 Data integrity

- `projects.ts`: every entry has non-empty `name/summary/problem/approach/technologies`; `screenshots` entries have positive `width`/`height` and `alt` text (a11y regression guard).
- `site.links`: hrefs match `^(https?://|mailto:)` — guards the unvalidated-href finding (audit L7).
- `journey`/`skills`/`explorations` levels are valid `Level` values.

---

## 3. Component Tests — Vitest + RTL (jsdom)

Lower priority — components are thin — but cheap wins:

- **`Navigation`**: renders all `NAV_ITEMS`; mobile menu toggles `aria-expanded`; Escape closes; `aria-current` reflects IntersectionObserver entries (mock `IntersectionObserver`).
- **`ReplayIntro`**: click removes `INTRO_SEEN_KEY` from localStorage and reloads (mock `window.location`/`localStorage`).
- **`RobotMount`**: with `webgl=false` → renders `RobotFallback`; error boundary → fallback. Requires mocking `hasWebGL`/`useReducedMotion` — moderate effort, do only if the fallback path is touched again.
- **`useReducedMotion`**: reflects `matchMedia` changes and cleans up the listener.

---

## 4. E2E Tests — Playwright (highest value)

Playwright covers what unit tests can't: real GSAP timelines, ScrollTrigger, the canvas, localStorage, and `prefers-reduced-motion` emulation. Suggested spec: `e2e/portfolio.spec.ts`.

### 4.1 Critical flows

```ts
import { test, expect } from "@playwright/test";

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => localStorage.clear());
});

test("page load plays intro, then reveals content", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("[data-intro-status]")).toBeVisible();
  // skip to keep the test fast
  await page.getByRole("button", { name: "Skip intro" }).click();
  await expect(page.locator("[data-intro-root]")).toBeHidden();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // robot HUD eventually leaves BOOT
  await expect(page.locator("text=builder.state")).not.toContainText("boot", { timeout: 10_000 });
});

test("intro plays even if a legacy completion flag exists", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("little-builder-intro-seen", "1"));
  await page.goto("/");
  await expect(page.locator("[data-intro-status]")).toBeVisible();
  await page.getByRole("button", { name: "Skip intro" }).click();
  await expect(page.locator("[data-intro-root]")).toBeHidden();
});

test("skip button works even before GSAP loads", async ({ page }) => {
  // throttle network so the dynamic import is slow, click Skip immediately
  await page.goto("/");
  await page.getByRole("button", { name: "Skip intro" }).click();
  await expect(page.locator("[data-hero]").first()).toBeVisible({ timeout: 15_000 });
}); // documents audit finding H3

test("scroll drives robot sections and reveals cards", async ({ page }) => {
  await page.goto("/");
  await page.locator("#projects").scrollIntoViewIfNeeded();
  await expect(page.locator("[data-card]").first()).toBeVisible();
  await expect(page.locator("#journey [data-node].is-lit").first()).toBeVisible();
});

test("reduced motion: no intro, content visible immediately", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("[data-intro-root]")).toBeHidden();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("no WebGL: SVG fallback renders", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/");
  await expect(page.locator("svg")).toBeVisible(); // RobotFallback
});
```

### 4.2 Mobile viewport pass

Repeat the smoke tests at `viewport: { width: 390, height: 844 }` and `hasTouch: true` — the tier logic (640/1024 breakpoints), the `hidden sm:block` fallback, and the mobile menu are the responsive risk areas.

### 4.3 Console-hygiene assertion

Add a global check: fail the test run on `pageerror` or `console.error` — catches R3F warnings (e.g., "three is not defined", shader compile errors on real GPUs via SwiftShader).

---

## 5. Visual Regression (optional, high polish value)

For a portfolio whose pitch is visual craft, screenshot diffs are arguably the *most* relevant tests:

- Playwright `toHaveScreenshot()` at desktop + mobile for: hero (post-intro), journey mid-scroll, projects section, contact/ready state.
- Robot pose snapshots per mode are hard to time deterministically — instead assert *structural* things (arm rotation ranges) via a test-only debug hook if desired; skip otherwise.

Keep a small tolerance (`maxDiffPixelRatio: 0.01`) — font rasterization differs across OSes.

---

## 6. Performance Budgets (Lighthouse CI)

Add `@lhci/cli` or use Playwright + `lighthouse` programmatically in CI:

| Metric | Budget | Notes |
|---|---|---|
| Performance score (mobile) | ≥ 90 | Three.js is deferred; main risk is fonts + always-on rAF |
| LCP | < 2.5 s | Hero text is SSR'd — should pass easily |
| CLS | < 0.05 | `min-h-svh`, image dimensions already set |
| Total JS (initial) | < 250 KB gz | Verify three.js/R3F/gsap chunks are NOT in the initial graph (`next build` output + bundle analyzer) |
| Long tasks on load | 0 | Idle-gated robot mount should guarantee this |

`@next/bundle-analyzer` is worth adding to *verify* the dynamic-import split actually works as intended — the audit confirmed the code path, but a bundle graph is the proof.

---

## 7. CI Recommendation

Minimal GitHub Actions workflow:

```yaml
- npm ci
- npm run typecheck
- npm run lint
- npm run build
- npx vitest run
- npx playwright test   # includes the WebGL-off and reduced-motion specs
```

`npm audit --audit-level=high` as an informational step (currently 0 vulnerabilities).

---

## 8. What NOT to Test

- Pixel-perfect robot animation curves — they're tuned by eye; snapshot the *outcome states* (mode → pose mapping is unit-testable via POSES), not the motion.
- GSAP timeline internals — test observable outcomes (element visible/hidden, class added) via Playwright, not tween positions.
- Tailwind class output — snapshot-testing utility classes has negative ROI.

## 9. Suggested First Sprint

1. `vitest` + `RobotController.test.ts` — including the two failing tests that document H1/H2 (they'll pass once fixed).
2. Playwright smoke spec: intro skip, returning visit, reduced motion, scroll reveals.
3. `npm run build` bundle-analyzer check to confirm the three.js split.
4. Everything else as the project grows.
