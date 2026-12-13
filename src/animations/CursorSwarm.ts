import gsap from "gsap";
import { getGlyphTargets, type GlyphPoint } from "@/lib/glyph-sampling";

type TargetMode = "point" | "line" | "frame" | "image";

interface TrailPoint {
  x: number;
  y: number;
  life: number;
}

/** One cursor agent: normalized target inside its element, spawn above it, full life-cycle. */
interface Agent {
  nx: number;
  ny: number;
  sx: number;
  sy: number;
  bend: number;
  delay: number;
  flight: number;
  hover: number;
  exit: number;
  seed: number;
  ox: number;
  oy: number;
  ex: number;
  ey: number;
  px: number;
  py: number;
  trail: TrailPoint[];
  landed: boolean;
  done: boolean;
}

interface Ring {
  x: number;
  y: number;
  t: number;
}

interface CursorTask {
  element: HTMLElement;
  mode: TargetMode;
  duration: number;
  progress: number;
  startAt: number;
  agents: Agent[];
  rings: Ring[];
}

let canvas: HTMLCanvasElement | null = null;
let context: CanvasRenderingContext2D | null = null;
let rafId = 0;
let lastFrame = 0;
const tasks = new Set<CursorTask>();

const INK = "#D9541E";
const PAPER = "#F3EEE3";

function rand01(seed: number) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function easeOutCubic(t: number) {
  return 1 - (1 - t) * (1 - t) * (1 - t);
}

function easeInCubic(t: number) {
  return t * t * t;
}

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

function ensureCanvas() {
  if (canvas) return;
  canvas = document.createElement("canvas");
  canvas.dataset.cursorSwarm = "true";
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    zIndex: "29",
    pointerEvents: "none",
  });
  context = canvas.getContext("2d", { alpha: true, desynchronized: true });
  if (!context) {
    canvas = null;
    return;
  }
  document.body.appendChild(canvas);
  resize();
  window.addEventListener("resize", resize);
}

function destroyCanvas() {
  window.removeEventListener("resize", resize);
  canvas?.remove();
  canvas = null;
  context = null;
}

function resize() {
  if (!canvas || !context) return;
  const ratio = Math.min(window.devicePixelRatio || 1, window.innerWidth < 640 ? 1 : 1.35);
  canvas.width = Math.round(window.innerWidth * ratio);
  canvas.height = Math.round(window.innerHeight * ratio);
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function targetMode(element: HTMLElement): TargetMode {
  if (element.matches("img")) return "image";
  if (element.matches("[data-build-underline], [data-about-line], [data-toolkit-rule], [data-outline-edge], [data-journey-line]")) {
    return "line";
  }
  if (element.matches("article, [data-card], [data-projects-stage], [data-hero-cta], [data-outline-node], [data-fabrication-target], [data-hero-portrait-media]")) {
    return "frame";
  }
  return "point";
}

/** Normalized (0..1) landing spots for `count` cursors, chosen per element mode. */
function normalizedTargets(task: CursorTask, count: number): GlyphPoint[] {
  if (task.mode === "point") {
    const glyphs = getGlyphTargets(task.element);
    if (glyphs.length <= count) return glyphs;
    return Array.from({ length: count }, (_, i) => glyphs[Math.floor((i * glyphs.length) / count)]);
  }
  if (task.mode === "line") {
    const vertical = task.element.offsetHeight > task.element.offsetWidth;
    return Array.from({ length: count }, (_, i) => {
      const t = count === 1 ? 0.5 : 0.04 + (0.92 * i) / (count - 1);
      return vertical ? { x: 0.5, y: t } : { x: t, y: 0.5 };
    });
  }
  if (task.mode === "image") {
    const width = task.element.offsetWidth;
    const height = task.element.offsetHeight;
    const aspect = width / Math.max(height, 1);
    const cols = Math.max(2, Math.round(Math.sqrt(count * aspect)));
    const rows = Math.max(1, Math.ceil(count / cols));
    return Array.from({ length: count }, (_, i) => ({
      x: ((i % cols) + 0.5) / cols,
      y: (Math.floor(i / cols) + 0.5) / rows,
    }));
  }
  // frame: distribute along the four edges
  const perEdge = Math.max(1, Math.ceil(count / 4));
  const targets: GlyphPoint[] = [];
  for (let edge = 0; edge < 4 && targets.length < count; edge++) {
    for (let i = 0; i < perEdge && targets.length < count; i++) {
      const t = perEdge === 1 ? 0.5 : i / (perEdge - 1);
      if (edge === 0) targets.push({ x: t, y: 0 });
      else if (edge === 1) targets.push({ x: 1, y: t });
      else if (edge === 2) targets.push({ x: 1 - t, y: 1 });
      else targets.push({ x: 0, y: 1 - t });
    }
  }
  return targets;
}

function buildAgents(task: CursorTask, rect: DOMRect, count: number): Agent[] {
  const targets = normalizedTargets(task, count);
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const mobile = window.innerWidth < 640;

  return targets.map((tp, i) => {
    const tx = rect.left + tp.x * rect.width;
    const ty = rect.top + tp.y * rect.height;
    const r1 = rand01(i * 3 + task.duration * 91 + 1);
    const r2 = rand01(i * 5 + 17);
    const r3 = rand01(i * 7 + 31);
    const r4 = rand01(i * 11 + 47);
    const r5 = rand01(i * 13 + 59);
    const r6 = rand01(i * 17 + 71);

    // Spawn above the element with lateral spread so cursors descend onto the content.
    const sx = clamp(tp.x + (r1 - 0.5) * 0.9, -0.2, 1.2);
    const sy = -0.1 - r2 * (mobile ? 0.3 : 0.5);

    // Exit direction: mostly upward with lateral scatter, biased away from centre.
    const ang = Math.atan2(ty - cy, tx - cx) + (r3 - 0.5) * 1.1;
    const ex = Math.cos(ang) * (26 + r4 * 30) + (r5 - 0.5) * 46;
    const ey = Math.sin(ang) * (14 + r4 * 16) - (52 + r5 * 46);

    return {
      nx: tp.x,
      ny: tp.y,
      sx,
      sy,
      bend: (r3 - 0.5) * 2,
      delay: (i / Math.max(targets.length, 1)) * task.duration * 0.42 + r4 * 0.05,
      flight: task.duration * (task.mode === "image" ? 0.45 + r5 * 0.4 : 0.62 + r5 * 0.55),
      hover: 0.5 + r6 * 0.55,
      exit: 0.36 + r1 * 0.28,
      seed: i * 12.9898 + task.duration * 78.233,
      ox: 0,
      oy: 0,
      ex,
      ey,
      px: rect.left + sx * rect.width,
      py: rect.top + sy * rect.height,
      trail: [],
      landed: false,
      done: false,
    };
  });
}

function measure(task: CursorTask) {
  const element = task.element;
  const bounds = element.getBoundingClientRect();
  if (task.mode === "image") {
    if (bounds.width < 2 || bounds.height < 1) return null;
    return bounds;
  }
  const width = element.offsetWidth;
  const height = element.offsetHeight;
  if (width < 2 || height < 1) return null;
  return new DOMRect(bounds.left, bounds.top, width, height);
}

function activate(task: CursorTask) {
  ensureCanvas();
  if (!context) return;
  const rect = measure(task);
  if (!rect) return;

  const mobile = window.innerWidth < 640;
  const base = task.mode === "image" ? (mobile ? 8 : 16) : mobile ? 6 : 10;
  // Fewer agents per task when several constructions overlap.
  const count = Math.max(4, Math.round(base / Math.sqrt(tasks.size + 1)));
  task.agents = buildAgents(task, rect, count);
  task.startAt = performance.now();
  tasks.add(task);
  ensureLoop();
}

function ensureLoop() {
  if (!rafId) {
    lastFrame = performance.now();
    rafId = requestAnimationFrame(frame);
  }
}

function pushTrail(agent: Agent, x: number, y: number) {
  const last = agent.trail[agent.trail.length - 1];
  if (last && Math.hypot(x - last.x, y - last.y) < 0.8) return;
  agent.trail.push({ x, y, life: 1 });
  if (agent.trail.length > 14) agent.trail.shift();
}

function drawCursor(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, alpha: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.PI / 2);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = PAPER;
  ctx.strokeStyle = "#111111";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(0, -6.5);
  ctx.lineTo(1.7, 3.8);
  ctx.lineTo(3.2, 1.8);
  ctx.lineTo(5, 5);
  ctx.lineTo(6.4, 4.1);
  ctx.lineTo(4.6, 0.8);
  ctx.lineTo(7, 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.fillRect(1, -3.2, 1, 2.2);
  ctx.restore();
}

/** Construction overlay synced to the GSAP reveal progress (drawn rule/frame/wipe). */
function drawOverlay(ctx: CanvasRenderingContext2D, task: CursorTask, rect: DOMRect) {
  const rawProgress = clamp(task.progress, 0, 1);
  const p = task.mode === "image" ? rawProgress : smooth(rawProgress);
  if (p <= 0) return;
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;

  if (task.mode === "line") {
    const vertical = rect.height > rect.width;
    const length = vertical ? rect.height : rect.width;
    const x = vertical ? rect.left + rect.width / 2 : rect.left;
    const y = vertical ? rect.top : rect.top + rect.height / 2;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(vertical ? x : x + length * p, vertical ? y + length * p : y);
    ctx.stroke();
  } else if (task.mode === "frame" || task.mode === "image") {
    const inset = 3;
    const left = rect.left + inset;
    const right = rect.right - inset;
    const top = rect.top + inset;
    const bottom = rect.bottom - inset;
    if (right > left && bottom > top) {
      const edges: Array<[[number, number], [number, number]]> = [
        [[left, top], [right, top]],
        [[right, top], [right, bottom]],
        [[right, bottom], [left, bottom]],
        [[left, bottom], [left, top]],
      ];
      ctx.globalAlpha = 0.8;
      ctx.lineWidth = 0.9;
      edges.forEach(([a, b], edge) => {
        const local = smooth(clamp(p * edges.length - edge, 0, 1));
        if (local <= 0) return;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(a[0] + (b[0] - a[0]) * local, a[1] + (b[1] - a[1]) * local);
        ctx.stroke();
      });
      if (p > 0.85) {
        ctx.globalAlpha = 0.3 * ((p - 0.85) / 0.15);
        for (const [x, y] of [[left, top], [right, top], [right, bottom], [left, bottom]]) {
          ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
        }
      }
    }
    if (task.mode === "image") {
      const cols = 6;
      const rows = 6;
      ctx.globalAlpha = 0.07;
      ctx.strokeStyle = "#FFF4E4";
      ctx.lineWidth = 0.6;
      for (let i = 1; i < cols; i++) {
        const x = left + ((right - left) * i) / cols;
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.lineTo(x, bottom);
        ctx.stroke();
      }
      for (let i = 1; i < rows; i++) {
        const y = top + ((bottom - top) * i) / rows;
        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(right, y);
        ctx.stroke();
      }

      const reveal = clamp(task.progress, 0, 1);
      const scanY = top + (bottom - top) * reveal;
      ctx.globalAlpha = 0.055 * reveal;
      ctx.fillStyle = INK;
      ctx.fillRect(left, top, right - left, Math.max(0, scanY - top));
      ctx.globalAlpha = 0.45;
      ctx.strokeStyle = "#FFD9B8";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(left, scanY);
      ctx.lineTo(right, scanY);
      ctx.stroke();
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(left, scanY);
      ctx.lineTo(right, scanY);
      ctx.stroke();

      const corner = 9;
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = 1.2;
      for (const [x, y, dx, dy] of [
        [left, top, 1, 1],
        [right, top, -1, 1],
        [right, bottom, -1, -1],
        [left, bottom, 1, -1],
      ] as const) {
        ctx.beginPath();
        ctx.moveTo(x + dx * corner, y);
        ctx.lineTo(x, y);
        ctx.lineTo(x, y + dy * corner);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function renderFrame(now: number) {
  if (!context) return;
  const dt = clamp((now - lastFrame) / 1000, 0, 0.05);
  lastFrame = now;
  context.clearRect(0, 0, window.innerWidth, window.innerHeight);

  for (const task of tasks) {
    if (!task.element.isConnected) continue;
    const rect = measure(task);
    if (!rect) continue;

    drawOverlay(context, task, rect);

    const t = (now - task.startAt) / 1000;

    for (const agent of task.agents) {
      if (agent.done) continue;
      const lt = t - agent.delay;
      if (lt < 0) continue;

      const tx = rect.left + agent.nx * rect.width;
      const ty = rect.top + agent.ny * rect.height;
      const sx = rect.left + agent.sx * rect.width;
      const sy = rect.top + agent.sy * rect.height;

      let x = tx;
      let y = ty;
      let angle = 0;
      let alpha = 1;

      if (lt < agent.flight) {
        // Flight: quadratic bezier from above the element onto the target.
        const u = lt / agent.flight;
        const e = easeOutCubic(u);
        const mx = (sx + tx) / 2;
        const my = (sy + ty) / 2 - Math.hypot(tx - sx, ty - sy) * 0.06;
        const dx = tx - sx;
        const dy = ty - sy;
        const len = Math.max(1, Math.hypot(dx, dy));
        const cx = mx + (-dy / len) * agent.bend * len * 0.22;
        const cy = my + (dx / len) * agent.bend * len * 0.22;
        const inv = 1 - e;
        x = inv * inv * sx + 2 * inv * e * cx + e * e * tx;
        y = inv * inv * sy + 2 * inv * e * cy + e * e * ty;
        angle = Math.atan2(y - agent.py, x - agent.px);
        alpha = clamp(lt / 0.07, 0, 1);
        pushTrail(agent, x, y);
      } else if (lt < agent.flight + agent.hover) {
        // Hover: small organic jitter while "working" on the target.
        const jx = Math.sin(now * 0.004 + agent.seed) * 1.6 + Math.sin(now * 0.011 + agent.seed * 2.7) * 0.5;
        const jy = Math.cos(now * 0.005 + agent.seed * 1.3) * 1.3 + Math.cos(now * 0.009 + agent.seed) * 0.4;
        if (!agent.landed) {
          agent.landed = true;
          agent.ox = jx;
          agent.oy = jy;
          task.rings.push({ x: tx, y: ty, t: now });
          if (task.rings.length > 24) task.rings.shift();
        }
        x = tx + jx;
        y = ty + jy;
        angle = Math.atan2(jy - agent.oy, jx - agent.ox + 0.001);
        alpha = 0.95;
        // Keep a fading streak for a beat after landing.
        if (lt - agent.flight < 0.18) pushTrail(agent, x, y);
      } else {
        // Exit: peel away upward/outward and fade.
        const v = (lt - agent.flight - agent.hover) / agent.exit;
        if (v >= 1) {
          agent.done = true;
          continue;
        }
        const ev = easeInCubic(v);
        x = tx + agent.ox * (1 - ev) + agent.ex * ev;
        y = ty + agent.oy * (1 - ev) + agent.ey * ev;
        angle = Math.atan2(agent.ey, agent.ex);
        alpha = 1 - ev;
      }

      agent.px = x;
      agent.py = y;

      // Trail: decay lifetimes, drop dead points, draw fading segments.
      while (agent.trail.length && agent.trail[0].life <= 0) agent.trail.shift();
      context.save();
      context.strokeStyle = INK;
      context.lineWidth = 0.7;
      for (let i = agent.trail.length - 1; i > 0; i--) {
        const p1 = agent.trail[i];
        const p0 = agent.trail[i - 1];
        p1.life -= dt * 2.4;
        if (p1.life <= 0) continue;
        context.globalAlpha = p1.life * 0.3;
        context.beginPath();
        context.moveTo(p0.x, p0.y);
        context.lineTo(p1.x, p1.y);
        context.stroke();
      }
      context.restore();

      drawCursor(context, x, y, angle, alpha);
    }

    // Landing rings
    context.save();
    context.strokeStyle = INK;
    context.lineWidth = 0.8;
    for (const ring of task.rings) {
      const age = (now - ring.t) / 1000;
      if (age > 0.45) continue;
      context.globalAlpha = (1 - age / 0.45) * 0.55;
      context.beginPath();
      context.arc(ring.x, ring.y, 2 + age * 24, 0, Math.PI * 2);
      context.stroke();
    }
    context.restore();
    task.rings = task.rings.filter((ring) => now - ring.t < 500);
  }

  // Drop finished tasks; frame() stops the loop and removes the canvas when empty.
  for (const task of tasks) {
    const t = (now - task.startAt) / 1000;
    const alive = task.agents.some((a) => !a.done) || task.rings.length > 0;
    if (!alive || t > task.duration + 3) tasks.delete(task);
  }
}

function frame(now: number) {
  renderFrame(now);
  if (tasks.size > 0) rafId = requestAnimationFrame(frame);
  else {
    rafId = 0;
    destroyCanvas();
  }
}

/** Adds a cursor swarm to the same GSAP timeline that reveals its DOM target. */
export function animateCursorSwarm(
  timeline: gsap.core.Timeline,
  element: HTMLElement,
  at: number,
  duration: number,
) {
  const task: CursorTask = {
    element,
    mode: targetMode(element),
    duration,
    progress: 0,
    startAt: 0,
    agents: [],
    rings: [],
  };

  // Activation is deferred to the timeline position so agents spawn with fresh layout.
  timeline.call(() => activate(task), [], at);

  // The GSAP tween only drives the construction overlay progress; agents run on wall-clock.
  const proxy = { p: 0 };
  timeline.to(proxy, {
    p: 1,
    duration,
    ease: "none",
    onUpdate: () => {
      task.progress = proxy.p;
    },
    onComplete: () => {
      task.progress = 1;
    },
  }, at);
}

export function clearCursorSwarm() {
  tasks.clear();
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
  destroyCanvas();
}
