"use client";
import { useEffect, useRef } from "react";
import { robot } from "./RobotController";
import { getGlyphTargets, type GlyphPoint } from "@/lib/glyph-sampling";

interface Point { x: number; y: number }
interface Bounds extends Point { width: number; height: number }
interface Spark extends Point {
  vx: number;
  vy: number;
  bornAt: number;
  life: number;
  radius: number;
  color: string;
}

const SPARK_COLORS = ["#D9541E", "#E98642", "#FFF4E4"];
const STREAM_GLYPHS = "01<>+-{}[]:/";
const STREAM_COLORS = ["#D9541E", "#E98642", "#FFF4E4", "#F3EEE3"];
const MAX_DEPOSIT = 150;
const MAX_STREAMS = 7;

function getTargetBounds(element: HTMLElement): Bounds {
  if (element.matches("[data-build-underline]")) {
    const parent = element.parentElement?.getBoundingClientRect();
    if (parent) return { x: parent.left, y: parent.bottom - 2, width: parent.width, height: 2 };
  }
  const rect = element.getBoundingClientRect();
  return { x: rect.left, y: rect.top, width: rect.width, height: rect.height };
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function getWeldEdge(element: HTMLElement, bounds: Bounds): Point | null {
  if (element.dataset.fabricationState !== "welding") return null;
  const clip = getComputedStyle(element).clipPath;
  const rightInset = clip.match(/inset\([^)]*?\s([\d.]+)%/)?.[1];
  if (rightInset === undefined) return null;
  return {
    x: bounds.x + bounds.width * (1 - Number.parseFloat(rightInset) / 100),
    y: bounds.y + bounds.height / 2,
  };
}

class ConstructionTarget {
  constructor(readonly element: HTMLElement) {}

  get bounds() {
    return getTargetBounds(this.element);
  }

  drawFrame(context: CanvasRenderingContext2D, bounds: Bounds, progress: number) {
    if (!this.element.matches("article, [data-card], [data-hero-cta], [data-projects-stage], [data-fabrication-target]")) return;
    const perimeter = (bounds.width + bounds.height) * 2;
    context.save();
    context.globalAlpha *= 0.42 * (1 - progress * 0.55);
    context.strokeStyle = "#D9541E";
    context.lineWidth = 0.8;
    context.setLineDash([Math.max(1, perimeter * progress), perimeter]);
    context.strokeRect(bounds.x + 1, bounds.y + 1, bounds.width - 2, bounds.height - 2);
    context.restore();
  }
}

class ContactSparks {
  private sparks: Spark[] = [];
  private nextBurstAt = 0;

  reset() {
    this.sparks = [];
    this.nextBurstAt = 0;
  }

  draw(context: CanvasRenderingContext2D, source: Point, now: number) {
    if (now >= this.nextBurstAt) {
      for (let index = 0; index < 2; index++) {
        const angle = -Math.PI * 0.75 + (Math.random() - 0.5) * Math.PI * 0.55;
        const speed = 26 + Math.random() * 40;
        this.sparks.push({
          x: source.x + (Math.random() - 0.5) * 3,
          y: source.y + (Math.random() - 0.5) * 3,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          bornAt: now,
          life: 150 + Math.random() * 90,
          radius: 0.65 + Math.random() * 0.8,
          color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
        });
      }
      this.nextBurstAt = now + 95;
    }

    this.sparks = this.sparks.filter((spark) => now - spark.bornAt < spark.life);
    context.save();
    const baseAlpha = context.globalAlpha;
    for (const spark of this.sparks) {
      const age = (now - spark.bornAt) / spark.life;
      const elapsed = (now - spark.bornAt) / 1000;
      const x = spark.x + spark.vx * elapsed;
      const y = spark.y + spark.vy * elapsed + 35 * elapsed * elapsed;
      context.globalAlpha = baseAlpha * (1 - age);
      context.fillStyle = spark.color;
      context.beginPath();
      context.arc(x, y, spark.radius * (1 - age * 0.55), 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }
}

function cubic(start: Point, controlA: Point, controlB: Point, end: Point, progress: number): Point {
  const inverse = 1 - progress;
  return {
    x: inverse ** 3 * start.x + 3 * inverse ** 2 * progress * controlA.x + 3 * inverse * progress ** 2 * controlB.x + progress ** 3 * end.x,
    y: inverse ** 3 * start.y + 3 * inverse ** 2 * progress * controlA.y + 3 * inverse * progress ** 2 * controlB.y + progress ** 3 * end.y,
  };
}

/** Orange glyph streams travelling from the torch tip onto the weld target's letterforms. */
class DataStreams {
  private readonly cache = new WeakMap<HTMLElement, GlyphPoint[]>();

  private normalizedTargets(element: HTMLElement): GlyphPoint[] {
    let points = this.cache.get(element);
    if (!points) {
      points = getGlyphTargets(element);
      this.cache.set(element, points);
    }
    if (points.length <= 48) return points;
    const stride = Math.ceil(points.length / 48);
    return points.filter((_, index) => index % stride === 0);
  }

  draw(context: CanvasRenderingContext2D, element: HTMLElement, bounds: Bounds, source: Point, progress: number, now: number) {
    if (progress < 0.03) return;
    const normalized = this.normalizedTargets(element);
    if (!normalized.length) return;
    const streamCount = window.innerWidth < 640 ? 4 : MAX_STREAMS;
    context.save();
    const baseAlpha = context.globalAlpha;
    context.font = "9px 'JetBrains Mono Variable', monospace";
    context.textAlign = "center";
    context.textBaseline = "middle";

    for (let stream = 0; stream < streamCount; stream++) {
      const target = normalized[(stream * 31) % normalized.length];
      const end = { x: bounds.x + target.x * bounds.width, y: bounds.y + target.y * bounds.height };
      const dx = end.x - source.x;
      const dy = end.y - source.y;
      const length = Math.max(1, Math.hypot(dx, dy));
      const bend = (stream % 2 ? 1 : -1) * Math.min(26, length * 0.1);
      const controlA = { x: source.x + (stream - (streamCount - 1) / 2) * 2, y: source.y + 16 };
      const controlB = {
        x: (source.x + end.x) / 2 - (dy / length) * bend,
        y: (source.y + end.y) / 2 + (dx / length) * bend + 12,
      };

      for (let fragment = 0; fragment < 4; fragment++) {
        const phase = clamp(progress * 1.7 - stream * 0.05 - fragment * 0.09, 0, 1);
        if (phase <= 0) continue;
        const point = cubic(source, controlA, controlB, end, phase);
        const glyph = STREAM_GLYPHS[(stream * 5 + fragment * 3 + Math.floor(now / 160)) % STREAM_GLYPHS.length];
        context.globalAlpha = baseAlpha * (1 - phase * 0.5) * (1 - progress * 0.4);
        context.fillStyle = STREAM_COLORS[(stream + fragment) % STREAM_COLORS.length];
        context.fillText(glyph, point.x, point.y);
      }
    }
    context.restore();
  }
}

interface DepositSample {
  /** Points in deposition order: row bands, each swept along the weld direction. */
  points: Point[];
  /** Row band index per point, used to stitch a continuous weld seam. */
  bands: number[];
  thresholds: number[];
}

const DEPOSIT_ROWS = 5;

/**
 * Lays a precise weld seam across the target's letterforms: particles deposit in
 * ordered row sweeps (like a welder working line by line) and consecutive deposits
 * are stitched into a fine bead, instead of scattered "sprinkles".
 */
class Deposition {
  private readonly cache = new WeakMap<HTMLElement, DepositSample>();

  private sample(element: HTMLElement): DepositSample {
    let sample = this.cache.get(element);
    if (sample) return sample;
    const normalized = getGlyphTargets(element);
    const count = Math.min(MAX_DEPOSIT, normalized.length);
    const stride = normalized.length / count;
    const picked = Array.from({ length: count }, (_, index) => normalized[Math.floor(index * stride)]);

    // Bucket into horizontal bands, then order each band left→right. The sweep
    // feels like typing: one clean line at a time, never random scatter.
    const bandOf = (p: GlyphPoint) => Math.min(DEPOSIT_ROWS - 1, Math.floor(p.y * DEPOSIT_ROWS));
    picked.sort((a, b) => bandOf(a) - bandOf(b) || a.x - b.x || a.y - b.y);

    const points: Point[] = [];
    const bands: number[] = [];
    const thresholds: number[] = [];
    picked.forEach((point, index) => {
      points.push({ x: point.x, y: point.y });
      bands.push(bandOf(point));
      // Sequential thresholds keep the front moving in one direction.
      thresholds.push(0.08 + 0.86 * (index / Math.max(1, picked.length - 1)) + ((index * 0.6180339887) % 1) * 0.008);
    });
    sample = { points, bands, thresholds };
    this.cache.set(element, sample);
    return sample;
  }

  draw(context: CanvasRenderingContext2D, element: HTMLElement, bounds: Bounds, progress: number) {
    if (progress < 0.06) return;
    const { points, bands, thresholds } = this.sample(element);
    context.save();
    const baseAlpha = context.globalAlpha;

    // Stitch deposited neighbours into a weld bead, one segment per row band.
    const lastInBand: (Point | null)[] = Array.from({ length: DEPOSIT_ROWS }, () => null);
    context.strokeStyle = "#D9541E";
    context.lineWidth = 1;
    for (let index = 0; index < points.length; index++) {
      if (progress < thresholds[index]) continue;
      const band = bands[index];
      const x = bounds.x + points[index].x * bounds.width;
      const y = bounds.y + points[index].y * bounds.height;
      const prev = lastInBand[band];
      if (prev) {
        context.globalAlpha = baseAlpha * 0.4;
        context.beginPath();
        context.moveTo(prev.x, prev.y);
        context.lineTo(x, y);
        context.stroke();
      }
      lastInBand[band] = { x, y };
    }

    // Bright deposition dots mark the seam's leading edge.
    for (let index = 0; index < points.length; index++) {
      const local = (progress - thresholds[index]) / 0.04;
      if (local <= 0) continue;
      const point = points[index];
      const x = bounds.x + point.x * bounds.width;
      const y = bounds.y + point.y * bounds.height;
      context.globalAlpha = baseAlpha * Math.min(1, local) * 0.9;
      context.fillStyle = index % 9 === 0 ? "#FFF4E4" : "#D9541E";
      const size = index % 11 === 0 ? 2 : 1.3;
      context.fillRect(x - size / 2, y - size / 2, size, size);
    }
    context.restore();
  }
}

class FabricationController {
  private readonly sparks = new ContactSparks();
  private readonly streams = new DataStreams();
  private readonly deposition = new Deposition();
  private readonly targets = new WeakMap<HTMLElement, ConstructionTarget>();

  private constructionTarget(element: HTMLElement) {
    let target = this.targets.get(element);
    if (!target) {
      target = new ConstructionTarget(element);
      this.targets.set(element, target);
    }
    return target;
  }

  draw(context: CanvasRenderingContext2D, now: number) {
    const hasActive = robot.pruneExpiredWelds(now);
    if (!hasActive || robot.mode !== "BUILD" || !robot.torchScreen.active || robot.reduced) {
      context.clearRect(0, 0, window.innerWidth, window.innerHeight);
      this.sparks.reset();
      return hasActive;
    }

    const progress = clamp(robot.weldProgress, 0, 1);
    const source = { x: robot.torchScreen.x, y: robot.torchScreen.y };
    const fade = 1 - clamp((progress - 0.9) / 0.1, 0, 1);
    context.clearRect(0, 0, window.innerWidth, window.innerHeight);
    context.save();
    context.globalAlpha = fade;
    context.fillStyle = "#FFF4E4";
    context.shadowColor = "#D9541E";
    context.shadowBlur = 5;
    context.beginPath();
    context.arc(source.x, source.y, 1.5, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;
    this.sparks.draw(context, source, now);

    for (const weld of robot.activeWelds) {
      const target = this.constructionTarget(weld.el);
      const bounds = target.bounds;
      if (bounds.width < 2 || bounds.height < 1) continue;
      target.drawFrame(context, bounds, progress);
      this.streams.draw(context, weld.el, bounds, source, progress, now);
      this.deposition.draw(context, weld.el, bounds, progress);
      const bead = getWeldEdge(weld.el, bounds);
      if (bead) {
        context.fillStyle = "#FFF4E4";
        context.shadowColor = "#D9541E";
        context.shadowBlur = 3;
        context.beginPath();
        context.arc(bead.x, bead.y, 2, 0, Math.PI * 2);
        context.fill();
        context.shadowBlur = 0;
      }
    }

    context.restore();
    return true;
  }
}

export default function DigitalFabrication() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { alpha: true, desynchronized: true });
    if (!canvas || !context) return;

    const controller = new FabricationController();
    let rafId = 0;
    let pixelRatio = 1;
    const resize = () => {
      pixelRatio = Math.min(window.devicePixelRatio || 1, window.innerWidth < 640 ? 1 : 1.35);
      canvas.width = Math.round(window.innerWidth * pixelRatio);
      canvas.height = Math.round(window.innerHeight * pixelRatio);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };
    const renderFrame = (now: number) => {
      if (document.hidden) {
        rafId = 0;
        return;
      }
      const active = controller.draw(context, now);
      if (active) rafId = requestAnimationFrame(renderFrame);
      else rafId = 0;
    };
    const wake = () => {
      if (!rafId && robot.activeWelds.length > 0) rafId = requestAnimationFrame(renderFrame);
    };
    const onVisibilityChange = () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else {
        wake();
      }
    };

    resize();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibilityChange);
    const unsubscribeWelds = robot.subscribeWelds(wake);
    const unsubscribeRobot = robot.subscribe(wake);
    wake();

    return () => {
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      unsubscribeWelds();
      unsubscribeRobot();
      if (rafId) cancelAnimationFrame(rafId);
      context.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[29]"
    />
  );
}
