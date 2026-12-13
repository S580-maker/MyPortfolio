import { robot, type ConstructionPayload } from "./RobotController";

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export function beginRobotFabrication(
  element: HTMLElement,
  durationMs: number,
  payload: ConstructionPayload = "panel",
) {
  if (robot.reduced || !element.isConnected) return;
  const bounds = element.getBoundingClientRect();
  const centerX = bounds.left + bounds.width / 2;
  const targetX = centerX < window.innerWidth / 2 ? 120 : window.innerWidth - 120;
  const isHeadline = element.matches("[data-headline-piece]");
  const offsetX = isHeadline ? 42 - bounds.width / 2 : targetX - centerX;
  robot.setDomTarget(element, { x: offsetX, y: isHeadline ? -62 : 0 }, "BUILD");
  robot.setTask("BUILD", payload, 0.9);
  robot.startWelds([{
    el: element,
    anchor: "center",
    kind: "build",
    durationMs: Math.max(700, durationMs + 250),
  }]);
}

export function finishRobotFabrication() {
  robot.clearWelds();
  if (robot.reduced) {
    robot.endIntro();
    return;
  }
  // Hold position briefly in a neutral pose so the build reads as finished work,
  // then retire to the dock instead of snapping away the moment the timeline ends.
  robot.setTask("IDLE", null, 0);
  robot.dockAfter(2.4);
}

/**
 * Sends the robot to study a finished element — the "quality check" beat.
 * Skipped while the robot is welding or travelling so it never interrupts fabrication.
 */
export function inspectRobotTarget(element: HTMLElement | null, dwellMs = 1900) {
  if (!element || robot.reduced) return;
  if (robot.activeWelds.length > 0) return;
  if (robot.mode === "MOVE" || robot.mode === "BUILD" || robot.mode === "BOOT") return;
  const rect = element.getBoundingClientRect();
  // Stand off to the side so the inspection pose never covers the content.
  const standX = rect.left + rect.width / 2 < window.innerWidth / 2 ? rect.right + 150 : rect.left - 150;
  robot.setDomTarget(element, {
    x: Math.max(-220, Math.min(220, standX - (rect.left + rect.width / 2))),
    y: 0,
  }, "INSPECT", dwellMs);
}

const PRINT_COLS = 72;

/**
 * Builds an element's media into view in real time: the screenshot is sampled
 * into a coarse color grid and "developed" scanline-by-scanline on a canvas
 * overlay, trailed by a glowing print head driven by `robot.weldProgress`.
 * When the weld completes the overlay fades and the real picture appears.
 * Returns false under reduced motion.
 */
export function fabricateMediaInRealTime(element: HTMLElement | null, durationMs = 1900) {
  if (!element || robot.reduced || !element.isConnected) return false;

  const rect = element.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const side = centerX < window.innerWidth / 2 ? 1 : -1;
  // Stand beside the work so the hull never covers what is being built.
  const standX = clamp(side * (rect.width / 2 + 130), -240, 240);
  robot.setDomTarget(element, { x: standX, y: -70 }, "BUILD");
  robot.setTask("BUILD", "panel", 0.9);
  robot.startWelds([{ el: element, anchor: "center", kind: "build", durationMs: durationMs + 400 }]);

  element.dataset.fabricationState = "welding";

  const cssW = Math.max(1, element.clientWidth);
  const cssH = Math.max(1, element.clientHeight);
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

  // Canvas overlay: sand base, then mosaic cells drawn in scanline order.
  const overlay = document.createElement("div");
  overlay.className = "weld-print";
  overlay.setAttribute("aria-hidden", "true");
  const canvas = document.createElement("canvas");
  canvas.className = "weld-print-canvas";
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = getComputedStyle(element.parentElement ?? element).backgroundColor || "#E8E0D2";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  const head = document.createElement("b");
  head.className = "weld-print-head";
  const bloom = document.createElement("b");
  bloom.className = "weld-print-bloom";
  overlay.append(canvas, head, bloom);
  element.appendChild(overlay);

  // Sample the real screenshot into a coarse palette, one colour per cell.
  let palette: Uint8ClampedArray | null = null;
  let cols = 0;
  let rows = 0;
  let cellW = 0;
  let cellH = 0;
  let drawn = 0;
  let total = 0;
  const img = element.querySelector("img");
  const src = img?.currentSrc || img?.getAttribute("src");
  if (ctx && src) {
    const probe = new Image();
    probe.src = src;
    probe.decode().then(() => {
      if (!probe.naturalWidth || !element.isConnected) return;
      cols = PRINT_COLS;
      rows = Math.max(8, Math.min(48, Math.round((cols * cssH) / cssW)));
      const sample = document.createElement("canvas");
      sample.width = cols;
      sample.height = rows;
      const sampleCtx = sample.getContext("2d", { willReadFrequently: true });
      if (!sampleCtx) return;
      sampleCtx.drawImage(probe, 0, 0, cols, rows);
      palette = sampleCtx.getImageData(0, 0, cols, rows).data;
      cellW = canvas.width / cols;
      cellH = canvas.height / rows;
      total = cols * rows;
    }).catch(() => { /* mosaic unavailable — sand cover + head still play */ });
  }

  const startedAt = performance.now();
  const fallbackAt = startedAt + 2600;
  let rafId = 0;
  let arrived = false;

  const finish = () => {
    cancelAnimationFrame(rafId);
    overlay.style.opacity = "0";
    window.setTimeout(() => overlay.remove(), 300);
    element.dataset.fabricationState = "cool";
    window.setTimeout(() => {
      if (element.dataset.fabricationState === "cool") element.dataset.fabricationState = "";
    }, 480);
    finishRobotFabrication();
  };

  const frame = () => {
    if (!element.isConnected || robot.activeWelds[0]?.el !== element) {
      finish();
      return;
    }
    const now = performance.now();
    if (robot.mode === "BUILD") arrived = true;
    let progress: number;
    if (arrived) {
      // Real time: the print head is the weld clock itself.
      progress = clamp(robot.weldProgress, 0, 1);
    } else if (now > fallbackAt) {
      // Robot never reached BUILD (interrupted): finish on our own clock.
      arrived = true;
      progress = clamp((now - fallbackAt) / durationMs, 0, 1);
    } else {
      progress = 0;
    }

    // Develop the mosaic: reveal cells in strict scanline order up to the head.
    if (palette && ctx && total > 0) {
      const target = Math.min(total, Math.floor(progress * total));
      while (drawn < target) {
        const offset = drawn * 4;
        const row = Math.floor(drawn / cols);
        const col = drawn % cols;
        ctx.fillStyle = `rgb(${palette[offset]},${palette[offset + 1]},${palette[offset + 2]})`;
        ctx.fillRect(col * cellW, row * cellH, cellW + 0.75, cellH + 0.75);
        drawn++;
      }
    }

    const headY = progress * cssH;
    head.style.transform = `translateY(${headY}px)`;
    bloom.style.transform = `translateY(${headY - 64}px)`;
    bloom.style.opacity = progress > 0.01 && progress < 0.99 ? "1" : "0";

    if (progress >= 1) finish();
    else rafId = requestAnimationFrame(frame);
  };
  rafId = requestAnimationFrame(frame);
  return true;
}
