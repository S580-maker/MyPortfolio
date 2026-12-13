# Performance Review — Stephen Obodai Portfolio

**Date:** 2026-12-11 · Companion to `TECHNICAL_AUDIT.md`

Scope: loading performance, rendering efficiency, animation-loop cost, memory behavior, mobile GPU constraints, and layout stability.

---

## 1. What's Already Good

The implementation gets the expensive things right:

| Concern | Status | Evidence |
|---|---|---|
| Initial JS bundle | Three.js + R3F excluded from first load via `next/dynamic(ssr:false)` + `requestIdleCallback` | `RobotMount.tsx:7,38-50` |
| GSAP/ScrollTrigger | Dynamically imported inside an effect, never in the SSR path | `Choreographer.tsx:15-19` |
| Per-frame React renders | Zero — all animation state lives in refs and the controller singleton | `RobotModel.tsx:25-29` |
| Per-frame allocations | None — particle system uses preallocated `Float32Array`s updated in place | `RobotGeometry.tsx:71-103` |
| Draw calls | ~25 meshes sharing 7 materials and 8 geometries | `RobotGeometry.tsx:8-19`, `RobotMaterials.ts` |
| Shadows / post-processing | None — the single biggest mobile-GPU win | `Lighting()` in `RobotGeometry.tsx:21-29` |
| Lights | 2 directional + 1 hemisphere + 1 small-range point light; no shadow maps | same |
| Adaptive quality | One-time DPR downgrade if first ~150 frames average >33 ms | `RobotScene.tsx:10-24` |
| Layout shift | `width`/`height` on screenshots, `min-h-svh` sections, fonts swap | `ProjectCard.tsx:44`, `globals.css` |
| Idle cost (reduced motion) | `frameloop="demand"` — GPU only renders on state change | `RobotScene.tsx:58` |
| Cleanup | `ctx.revert()`, all listeners removed, `io.disconnect()`, `matchMedia` listener removed | `ScrollAnimation.ts:74`, `InteractionAnimation.ts:28-35` |

---

## 2. Issues Found (ordered by impact)

### P1 — HIGH: Three variable font families loaded up front

`@fontsource-variable/{space-grotesk,inter,jetbrains-mono}` in `layout.tsx` ship three full-range variable woff2 files (~300–500 KB total, render-blocking via the CSS `@import` chain). JetBrains Mono is used only for small labels (`font-mono text-[11px]`).

**Fix:** measure first (DevTools → Network, filter `woff2`). Options: switch to `next/font` with `subsets`/`weight` ranges, drop JetBrains Mono to a system mono stack (`ui-monospace` is already the fallback and looks near-identical at 11px), or preload only Space Grotesk + Inter.

### P2 — HIGH: `tier` never updates on resize/orientation change

`RobotScene.tsx:39-42` reads `window.innerWidth` once in a `useState` initializer. Consequences on a device that rotates or is resized:

- DPR stays at the mount-time value (`dpr={[1, 1.75|1.5|1.25]}`, line 56)
- `particles` stays 0 on mobile even if the window grows
- `antialias` stays off/on regardless of current viewport

On a phone rotated to landscape (height still <640 wide? — width becomes ~800 → tablet tier deserved), the scene keeps mobile settings. Conversely a desktop window narrowed below 640px keeps `antialias:true, dpr≤1.75, particles:18`.

**Fix:** move tier into state updated by the existing `resize` listener in `InteractionAnimation.ts` (or a `ResizeObserver`/`useThree(s=>s.size)` subscription inside the Canvas), and pass `particles`/`dpr`/`antialias` as derived props.

### P3 — MEDIUM: `frameloop="always"` renders 60 fps forever, even when nothing changes

For non-reduced users the Canvas renders continuously. Most of the time the robot is in `IDLE` — the visible delta per frame is a slow sine float (`float: 0.04` amplitude) and an occasional blink. This is the intended "alive" feel, so it's a judgment call, but on battery-powered devices it's the largest sustained cost on the page.

**Mitigations to consider (in order of effort):**

1. R3F's built-in `frameloop` can't do "render only when dirty" for continuous sine motion — but you *can* throttle: render at 30 fps via `frameloop="always"` + a custom `useFrame` skip, or accept it.
2. `powerPreference: "high-performance"` (line 57) forces the discrete GPU on dual-GPU laptops. For a mostly-static scene, `"default"` would let the OS pick the efficient GPU — likely a free battery win with imperceptible visual difference. **Recommend trying `"default"` first.**
3. `AdaptiveQuality` only ever downgrades DPR once; it never restores it. Acceptable.

### P4 — MEDIUM: `AdaptiveQuality` measures the wrong thing on slow-but-fine devices

`RobotScene.tsx:13-22`: sums `dt` for frames 31–150 and divides by 120. Two issues:

- It includes the module-load/compile jank of the first frames only partially (starts counting at frame 31 — actually reasonable), but a single GC pause or tab-switch during the window can trip the `>0.03` threshold and permanently drop DPR to 1 for the session.
- It uses `dtRaw`, which on a 120 Hz+ display or a throttled background tab is noisy.

**Fix:** require the *median* or a sustained-fraction check (e.g., downgrade only if >50% of the window exceeded 33 ms), or re-test after 10 s and restore DPR if the device recovered.

### P5 — MEDIUM: Scroll-driven work is per-frame but cheap; one real inefficiency

`ScrollAnimation.ts` is well-built — `ScrollTrigger` only observes, `scrub: 0.4` on the journey line, `once: true` batches for reveals/cards. Two notes:

- `onUpdate: (self) => robot.setProgress(id, self.progress)` fires on every scroll tick for **every** section trigger (6 triggers × scroll events). `setProgress` early-returns except for `projects > 0.75`, so cost is trivial — but it does allocate a closure per trigger; fine.
- `ScrollTrigger.batch` + `gsap.set(reveals, {opacity:0, y:24})` hides content only *after* the GSAP chunk loads — good progressive enhancement. But if the chunk is slow, users see un-hidden content pop into hidden state then re-animate (a visible "flash-hide"). Mitigation: hide `[data-reveal]`/`[data-card]` via a CSS class added by the boot script when `js-anim` is set (same pattern as `[data-hero]`), so hidden state exists from first paint. This also fixes a subtler issue: users with JS enabled but slow networks currently see content *before* it gets hidden.

### P6 — MEDIUM: `hasWebGL()` probe leaks a WebGL context

`RobotMount.tsx:17-27` creates a context to test support and never calls `loseContext()`. On browsers with ~8-context caps this wastes one slot permanently (the result is cached, but the leaked context lives until page unload).

**Fix:** `canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext()` after the check.

### P7 — LOW: `MeshPhysicalMaterial` with clearcoat on the shell/visor

`shell` and `visor` use `MeshPhysicalMaterial` with `clearcoat: 1` — the most expensive standard material in three.js (extra specular lobes per light). With only ~3 lights and one robot it's fine on desktop, but on low-end mobile it's the largest per-fragment cost in the scene.

**Fix if profiling shows fragment-bound:** `MeshStandardMaterial` with `envMapIntensity`-free setup looks nearly identical for a matte ceramic robot; or keep physical but it's a defensible choice — measure before changing.

### P8 — LOW: `SphereGeometry(1, 40, 28)` is over-tessellated for its on-screen size

The main shell sphere is 40×28 segments (~2.2k tris) rendered at ~0.5 world units — sub-pixel tessellation on most screens. `sphereLow` (16×12) is used for everything else. Dropping `sphere` to ~24×18 saves ~1k tris with zero visible difference.

### P9 — LOW: `points` particle buffer uploads every frame

`ParticleSystem.update` sets `position.needsUpdate = true` every frame → full buffer re-upload (18×3 floats — trivial, ~216 bytes). Non-issue, noted for completeness. `frustumCulled={false}` is correct since positions are in robot-local space that moves.

### P10 — LOW: Fonts — see P1. Also `document.fonts.ready → ScrollTrigger.refresh()` is good practice already in place.

---

## 3. Memory & Lifecycle Audit

| Resource | Created | Disposed? | Verdict |
|---|---|---|---|
| GSAP timeline | `playIntro` | `tl.kill()` on teardown | ✅ |
| ScrollTriggers + context | `gsap.context` | `ctx.revert()` | ✅ |
| Window listeners (6) | `bindRobotInteractions` | all removed | ✅ |
| IntersectionObserver | `Navigation` | `io.disconnect()` | ✅ |
| matchMedia listener | `useReducedMotion` ×3 instances | removed | ✅ (3 listeners is trivial) |
| WebGL renderer | R3F Canvas | auto-disposed on unmount | ✅ |
| Geometries/materials | module level | never — app lifetime | ✅ acceptable |
| `ParticleSystem.geometry` | `useMemo` per count | **no dispose on count change** | ⚠️ only if `particles` prop changes — currently static per mount |
| Probe WebGL context | `hasWebGL` | **never released** | ⚠️ P6 |
| `document.fonts.ready` promise | `ScrollAnimation` | no cancel | ✅ harmless |

**No leaks found in steady-state operation.** The only realistic leak is the one-time probe context (P6).

---

## 4. Mobile GPU Specifics

- `antialias: false` on mobile tier — correct.
- `dpr` capped at 1.25 on mobile — correct.
- `particles: 0` on mobile — correct.
- `powerPreference: "high-performance"` — questionable on phones; most mobile GPUs are already "the" GPU, but on dual-GPU laptops it forces the power-hungry one (see P3).
- No `touch-action`/gesture conflicts: canvas is `pointer-events:none`, page scroll is native — ScrollTrigger is observe-only. ✅
- `prefers-reduced-motion` gets `frameloop="demand"` — the strongest possible saving. ✅

## 5. Recommended Profiling Steps (before optimizing further)

1. `npm run build && npm start`, then Chrome DevTools → Performance, record a scroll through all sections on a mid-range Android (Lighthouse mobile throttling).
2. Check "Rendering → Frame Rendering Stats" for GPU raster cost; the scene is small enough that CPU/JS is unlikely to be the bottleneck — fonts and the always-on rAF loop are the likely costs.
3. Run Lighthouse mobile: expect deductions only in "Reduce unused JS" (three.js chunk is deferred, so likely fine) and possibly "Properly size images" if screenshots are added later.
4. Verify the font transfer size claim in P1 with a real build before acting.

## 6. Performance Priority Order

1. **P1 fonts** — verify size, then subset/preload.
2. **P2 tier-on-resize** — correctness + perf on orientation change.
3. **P3 `powerPreference:"default"`** — one-word change, likely free battery win.
4. **P5 CSS-hidden reveals** — removes the hide-flash and improves perceived perf.
5. **P6 context leak** — one-line fix.
6. P4/P7/P8 — only if profiling implicates them.
