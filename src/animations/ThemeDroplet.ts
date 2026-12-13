function dropSvg(next: "dark" | "light") {
  const dark = next === "dark";
  const top = dark ? "#3B3B3B" : "#FFFDF4";
  const bottom = dark ? "#0B0B0B" : "#E4DAC6";
  const stroke = dark ? "rgba(243,238,227,0.4)" : "rgba(17,17,17,0.6)";
  const highlight = dark ? "rgba(255,255,255,0.26)" : "rgba(255,255,255,0.85)";
  return `
<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">
  <defs>
    <linearGradient id="theme-drop-gradient" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${top}" />
      <stop offset="1" stop-color="${bottom}" />
    </linearGradient>
  </defs>
  <path d="M12 2.4c3.4 4.5 7 8.9 7 12.6a7 7 0 1 1-14 0c0-3.7 3.6-8.1 7-12.6z" fill="url(#theme-drop-gradient)" stroke="${stroke}" stroke-width="0.9" />
  <ellipse cx="9.4" cy="14.2" rx="1.7" ry="2.6" fill="${highlight}" opacity="0.55" transform="rotate(-18 9.4 14.2)" />
</svg>`;
}

let active = false;

/**
 * Plays a water-droplet theme transition. The droplet falls from `origin`,
 * splashes, then a circle of the incoming theme color spreads over the page.
 * `onCover` fires once the incoming theme is fully covered so the caller can
 * flip `data-theme` underneath the overlay.
 */
export function runThemeDroplet(
  origin: { x: number; y: number },
  next: "dark" | "light",
  onCover: () => void,
): boolean {
  if (active || typeof document === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    onCover();
    return true;
  }

  active = true;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const targetBg = next === "dark" ? "#111111" : "#F3EEE3";
  const impactX = Math.min(Math.max(origin.x, vw * 0.15), vw * 0.85);
  const impactY = Math.max(vh * 0.58, Math.min(vh * 0.8, origin.y + vh * 0.42));

  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText = "position:fixed;inset:0;z-index:90;pointer-events:none;overflow:hidden";

  const drop = document.createElement("div");
  drop.innerHTML = dropSvg(next);
  drop.style.cssText =
    "position:absolute;left:0;top:0;width:22px;height:22px;margin:-11px 0 0 -11px;will-change:transform,opacity";
  host.appendChild(drop);
  document.body.appendChild(host);

  const settle = (animation: Animation) => animation.finished.catch(() => {});

  (async () => {
    try {
      const detach = drop.animate(
        [
          { transform: `translate(${origin.x}px, ${origin.y}px) scale(0.2, 0.2)`, opacity: 0 },
          { transform: `translate(${origin.x}px, ${origin.y + 12}px) scale(1, 1.18)`, opacity: 1 },
        ],
        { duration: 210, easing: "cubic-bezier(.2,.7,.3,1)", fill: "forwards" },
      );
      await settle(detach);

      const fall = drop.animate(
        [
          { transform: `translate(${origin.x}px, ${origin.y + 12}px) scale(1, 1)` },
          {
            transform: `translate(${origin.x + (impactX - origin.x) * 0.4}px, ${origin.y + (impactY - origin.y) * 0.55}px) scale(0.95, 1.15)`,
            offset: 0.55,
          },
          { transform: `translate(${impactX}px, ${impactY}px) scale(1.08, 1.38)` },
        ],
        { duration: 860, easing: "cubic-bezier(.45,.02,.78,.35)", fill: "forwards" },
      );
      await settle(fall);

      const squash = drop.animate(
        [
          { transform: `translate(${impactX}px, ${impactY}px) scale(1.08, 1.38)` },
          { transform: `translate(${impactX}px, ${impactY + 5}px) scale(1.5, 0.5)` },
        ],
        { duration: 150, easing: "ease-out", fill: "forwards" },
      );
      await settle(squash);
      drop.remove();

      const splashBits: Promise<unknown>[] = [];
      const particleColor = next === "dark" ? "#111111" : "#F3EEE3";
      const ringColor = next === "dark" ? "rgba(17,17,17,0.4)" : "rgba(243,238,227,0.65)";
      const rnd = (i: number, salt: number) => {
        const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
        return v - Math.floor(v);
      };

      for (let i = 0; i < 3; i++) {
        const ring = document.createElement("div");
        ring.style.cssText =
          `position:absolute;left:${impactX}px;top:${impactY}px;width:14px;height:14px;` +
          `margin:-7px 0 0 -7px;border:2px solid ${ringColor};border-radius:50%;opacity:0`;
        host.appendChild(ring);
        splashBits.push(settle(ring.animate(
          [
            { transform: "scale(.3)", opacity: 0.85 },
            { transform: "scale(5.2)", opacity: 0 },
          ],
          { duration: 540 + i * 130, delay: i * 110, easing: "cubic-bezier(.16,.6,.3,1)", fill: "forwards" },
        )));
      }

      for (let i = 0; i < 12; i++) {
        const size = 3 + rnd(i, 1) * 4;
        const particle = document.createElement("div");
        particle.style.cssText =
          `position:absolute;left:${impactX}px;top:${impactY}px;width:${size}px;height:${size}px;` +
          `margin:${-size / 2}px 0 0 ${-size / 2}px;border-radius:50%;background:${particleColor}`;
        host.appendChild(particle);
        const angle = ((-90 + (rnd(i, 2) - 0.5) * 150) * Math.PI) / 180;
        const speed = 60 + rnd(i, 3) * 85;
        const vx = Math.cos(angle) * speed;
        const vy = Math.sin(angle) * speed;
        splashBits.push(settle(particle.animate(
          [
            { transform: "translate(0,0) scale(1)", opacity: 1 },
            { transform: `translate(${vx * 0.55}px, ${vy * 0.55 - 14}px) scale(0.9)`, opacity: 0.95, offset: 0.45 },
            { transform: `translate(${vx}px, ${vy * 0.8 + 70}px) scale(0.35)`, opacity: 0 },
          ],
          { duration: 540 + rnd(i, 4) * 220, easing: "cubic-bezier(.2,.6,.4,1)", fill: "forwards" },
        )));
      }

      await new Promise((resolve) => setTimeout(resolve, 380));

      const radius = Math.hypot(
        Math.max(impactX, vw - impactX),
        Math.max(impactY, vh - impactY),
      );
      const overlay = document.createElement("div");
      overlay.style.cssText =
        `position:absolute;inset:0;background:${targetBg};` +
        `clip-path:circle(0px at ${impactX}px ${impactY}px)`;
      host.appendChild(overlay);
      const spread = overlay.animate(
        [
          { clipPath: `circle(0px at ${impactX}px ${impactY}px)` },
          { clipPath: `circle(${radius}px at ${impactX}px ${impactY}px)` },
        ],
        { duration: 760, easing: "cubic-bezier(.5,.06,.3,1)", fill: "forwards" },
      );
      await settle(spread);

      onCover();
      const reveal = overlay.animate(
        [{ opacity: 1 }, { opacity: 0 }],
        { duration: 260, easing: "ease-in-out", fill: "forwards" },
      );
      await settle(reveal);
      await Promise.allSettled(splashBits);
    } catch {
      onCover();
    } finally {
      host.remove();
      active = false;
    }
  })();

  return true;
}
