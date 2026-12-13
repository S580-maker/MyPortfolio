import { POSES } from "./RobotState";

export type Mode = keyof typeof POSES;
type Listener = () => void;
export type ConstructionPayload = "toolbox" | "nav" | "type" | "rule" | "description" | "buttons" | "panel" | "node" | null;

export type WeldAnchor = "tl" | "tr" | "bl" | "br" | "center" | "top" | "left";

export interface WeldTarget {
  el: HTMLElement;
  anchor: WeldAnchor;
  kind: "build" | "calibrate";
  startedAt: number;
  durationMs: number;
}

const DOCK_DESKTOP = { x: 0.84, y: -0.76 };
const DOCK_COMPACT = { x: 0.82, y: -0.8 };

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

class RobotController {
  mode: Mode = "BOOT";
  reduced = false;
  compact = false;
  hover = false;
  poke = 0;
  eye = 0;
  work = 0;
  weldProgress = 0;
  payload: ConstructionPayload = null;
  spinTurns = 0;
  pixelRadius = 0.7;
  pointer = { x: 0, y: 0 };
  workTarget = { x: 0, y: 0 };
  torchScreen = { x: 0, y: 0, active: false };
  torchWorld = { x: 0, y: 0, z: 0 };
  weldDirection = 1;
  pos = { x: 0, y: 0.04 };
  vel = { x: 0, y: 0 };
  activeWelds: WeldTarget[] = [];
  builtSections = new Set<string>();

  private target = { x: 0, y: 0.04 };
  private sectionMode: Mode = "DOCKED";
  private subscribers = new Set<Listener>();
  private weldSubscribers = new Set<Listener>();
  private idleTimer = 0;
  private dockTimer = 0;

  subscribe = (listener: Listener) => {
    this.subscribers.add(listener);
    return () => {
      this.subscribers.delete(listener);
    };
  };

  subscribeWelds = (listener: Listener) => {
    this.weldSubscribers.add(listener);
    return () => {
      this.weldSubscribers.delete(listener);
    };
  };

  getMode = () => this.mode;

  private notify() {
    for (const listener of this.subscribers) listener();
  }

  private notifyWelds() {
    for (const listener of this.weldSubscribers) listener();
  }

  private dockCoords() {
    return this.compact ? DOCK_COMPACT : DOCK_DESKTOP;
  }

  private followHeadlineWeld() {
    const weld = this.activeWelds[0];
    if (
      this.mode !== "BUILD" ||
      !weld?.el.matches("[data-headline-piece]") ||
      weld.el.dataset.fabricationState !== "welding"
    ) return;
    const bounds = weld.el.getBoundingClientRect();
    const inset = getComputedStyle(weld.el).clipPath.match(/inset\([^)]*?\s([\d.]+)%/)?.[1];
    if (inset === undefined || bounds.width < 1 || bounds.height < 1) return;

    const edgeX = bounds.left + bounds.width * (1 - Number.parseFloat(inset) / 100);
    const bodyX = clamp(edgeX + 42, 38, window.innerWidth - 38);
    const bodyY = bounds.top + bounds.height / 2 - 62;
    const edge = {
      x: (edgeX / window.innerWidth) * 2 - 1,
      y: -((bounds.top + bounds.height / 2) / window.innerHeight * 2 - 1),
    };
    this.target.x = clamp((bodyX / window.innerWidth) * 2 - 1, this.compact ? -0.74 : -0.88, this.compact ? 0.74 : 0.88);
    this.target.y = clamp(-((bodyY / window.innerHeight) * 2 - 1), -0.74, 0.7);
    this.workTarget = edge;
    this.weldDirection = Math.sign(edgeX - bodyX) || -1;
  }

  boot() {
    if (this.mode !== "BOOT") return;
    this.mode = "BOOT";
    this.eye = 0;
    this.pos = { x: 0, y: 0.04 };
    const dock = this.dockCoords();
    this.target = { x: dock.x, y: dock.y };
    this.sectionMode = "DOCKED";
    this.notify();
  }

  placeAt(x: number, y: number) {
    this.pos.x = this.target.x = clamp(x, -0.84, 0.86);
    this.pos.y = this.target.y = clamp(y, -0.82, 0.72);
    this.vel.x = 0;
    this.vel.y = 0;
  }

  travelTo(x: number, y: number) {
    this.target.x = clamp(x, -0.84, 0.86);
    this.target.y = clamp(y, -0.82, 0.72);
  }

  setTask(mode: Mode, payload: ConstructionPayload = null, work = 0) {
    const approachingBuildTarget = mode === "BUILD" && this.mode === "MOVE" && this.sectionMode === "BUILD";
    if (!approachingBuildTarget) this.mode = mode;
    this.sectionMode = mode;
    this.payload = payload;
    this.work = clamp(mode === "BUILD" && payload ? Math.max(work, 0.4) : work, 0, 1);
    if (mode === "BUILD") this.weldProgress = 0;
    this.dockTimer = 0;
    this.notify();
  }

  endIntro() {
    this.dock();
  }

  setTarget(x: number, y: number, arrivalMode: Mode = "IDLE") {
    this.target.x = clamp(x, -0.84, 0.86);
    this.target.y = clamp(y, -0.82, 0.72);
    this.sectionMode = arrivalMode;
    this.mode = "MOVE";
    this.dockTimer = 0;
    this.notify();
  }

  /**
   * Moves the robot directly to a target DOM element for on-site construction.
   * When `autoDockMs` is provided, retires to the resting dock once work completes.
   */
  setDomTarget(
    el: HTMLElement | null,
    offsetPx: { x?: number; y?: number } = {},
    arrivalMode: Mode = "BUILD",
    autoDockMs = 0,
  ) {
    if (!el || typeof window === "undefined") return;
    const rect = el.getBoundingClientRect();
    const px = rect.left + rect.width / 2 + (offsetPx.x ?? 0);
    const py = rect.top + rect.height / 2 + (offsetPx.y ?? 0);
    const nx = (px / window.innerWidth) * 2 - 1;
    const ny = -((py / window.innerHeight) * 2 - 1);
    this.workTarget.x = ((rect.left + rect.width / 2) / window.innerWidth) * 2 - 1;
    this.workTarget.y = -(((rect.top + rect.height / 2) / window.innerHeight) * 2 - 1);
    const maxX = this.compact ? 0.74 : 0.88;
    this.target.x = clamp(nx, -maxX, maxX);
    this.weldDirection = Math.sign(this.workTarget.x - this.target.x) || 1;
    this.target.y = clamp(ny, -0.74, 0.7);
    this.sectionMode = arrivalMode;
    this.mode = "MOVE";
    this.dockTimer = autoDockMs > 0 ? autoDockMs / 1000 : 0;
    this.notify();
  }

  dock() {
    const d = this.dockCoords();
    this.target.x = d.x;
    this.target.y = d.y;
    this.sectionMode = "DOCKED";
    this.dockTimer = 0;
    const dist = Math.hypot(this.target.x - this.pos.x, this.target.y - this.pos.y);
    this.mode = dist > 0.04 ? "MOVE" : "DOCKED";
    this.notify();
  }

  /** Retires to the dock after `seconds` of idle time at the current work site. */
  dockAfter(seconds: number) {
    this.dockTimer = Math.max(this.dockTimer, seconds);
    this.notify();
  }

  startWelds(targets: Omit<WeldTarget, "startedAt">[]) {
    if (this.reduced) return;
    const now = performance.now();
    this.activeWelds = targets.map((t) => ({ ...t, startedAt: now }));
    this.notifyWelds();
  }

  clearWelds() {
    if (this.activeWelds.length === 0) return;
    this.activeWelds = [];
    this.notifyWelds();
  }

  pruneExpiredWelds(now: number) {
    const next = this.activeWelds.filter((w) => now - w.startedAt < w.durationMs && w.el.isConnected);
    if (next.length !== this.activeWelds.length) {
      this.activeWelds = next;
    }
    return this.activeWelds.length > 0;
  }

  markBuilt(id: string) {
    this.builtSections.add(id);
  }

  isBuilt(id: string) {
    return this.builtSections.has(id);
  }

  resetBuilt() {
    this.builtSections.clear();
  }

  setLayout(compact: boolean, reduced: boolean) {
    this.compact = compact;
    this.reduced = reduced;
    if (this.sectionMode === "DOCKED") {
      const d = this.dockCoords();
      this.target.x = d.x;
      this.target.y = d.y;
    }
    this.notify();
  }

  look(seconds: number) {
    this.mode = "LOOK_AROUND";
    this.idleTimer = Math.max(this.idleTimer, seconds);
    this.notify();
  }

  nudge() {
    this.poke = 1;
    this.spinTurns += 1; // Full 360-degree celebratory spin so visor always faces forward.
    this.mode = "CELEBRATE";
    this.idleTimer = 1.25;
    this.notify();
  }

  tick(delta: number) {
    const dt = Math.min(delta, 0.05);
    const smoothing = 1 - Math.exp(-8 * dt);
    const prevX = this.pos.x;
    const prevY = this.pos.y;
    this.pos.x += (this.target.x - this.pos.x) * smoothing;
    this.pos.y += (this.target.y - this.pos.y) * smoothing;
    this.vel.x = dt ? (this.pos.x - prevX) / dt : 0;
    this.vel.y = dt ? (this.pos.y - prevY) / dt : 0;
    const activeWeld = this.activeWelds[0];
    if (activeWeld) {
      this.weldProgress = clamp((performance.now() - activeWeld.startedAt) / activeWeld.durationMs, 0, 1);
    }
    this.followHeadlineWeld();
    this.poke = Math.max(0, this.poke - dt * 1.8);
    this.eye = Math.min(1, this.eye + dt * 1.4);
    this.idleTimer = Math.max(0, this.idleTimer - dt);

    const dist = Math.hypot(this.target.x - this.pos.x, this.target.y - this.pos.y);
    const speed = Math.hypot(this.vel.x, this.vel.y);

    if (this.mode === "BOOT" && this.eye >= 1) {
      this.mode = this.sectionMode;
      this.notify();
    } else if (this.mode === "MOVE" && dist < 0.035 && speed < 0.28) {
      this.mode = this.sectionMode;
      // The welding arc only exists once the manipulator reaches its work site:
      // restart the weld clock on arrival so streams and particles sync with BUILD.
      if (this.sectionMode === "BUILD" && this.activeWelds.length > 0) {
        const arrivedAt = performance.now();
        this.activeWelds = this.activeWelds.map((weld) => ({ ...weld, startedAt: arrivedAt }));
        this.notifyWelds();
      }
      this.notify();
    } else if (this.mode === "LOOK_AROUND" && this.idleTimer === 0) {
      this.mode = this.sectionMode;
      this.notify();
    } else if (this.mode === "CELEBRATE" && this.idleTimer === 0) {
      this.mode = this.sectionMode;
      this.notify();
    }

    if (this.dockTimer > 0 && this.mode !== "MOVE") {
      this.dockTimer = Math.max(0, this.dockTimer - dt);
      if (this.dockTimer === 0 && this.sectionMode !== "DOCKED") {
        this.dock();
      }
    }
  }
}

export const robot = new RobotController();

export function damp(value: number, target: number, lambda: number, dt: number) {
  return value + (target - value) * (1 - Math.exp(-lambda * dt));
}
