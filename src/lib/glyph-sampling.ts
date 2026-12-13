export interface GlyphPoint {
  x: number;
  y: number;
}

interface CachedGlyphs {
  key: string;
  points: GlyphPoint[];
}

const glyphCache = new WeakMap<HTMLElement, CachedGlyphs>();

function wrapText(context: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && context.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function getFrameTargets(): GlyphPoint[] {
  const targets: GlyphPoint[] = [];
  const steps = 18;
  for (let index = 0; index < steps; index++) {
    const position = index / (steps - 1);
    targets.push({ x: position, y: 0 }, { x: position, y: 1 }, { x: 0, y: position }, { x: 1, y: position });
  }
  return targets;
}

/**
 * Samples an element's rendered text on an offscreen canvas and returns normalized
 * (0..1) points that land on actual letterforms. Falls back to a frame grid for
 * elements without measurable text. Results are cached per element.
 */
export function getGlyphTargets(element: HTMLElement): GlyphPoint[] {
  const width = Math.max(1, element.clientWidth);
  const height = Math.max(1, element.clientHeight);
  if (element.matches("[data-build-underline]")) {
    return Array.from({ length: 72 }, (_, index) => ({
      x: index / 71,
      y: 0.5,
    }));
  }

  const text = (element.innerText || element.textContent || "").replace(/\s+/g, " ").trim();
  if (!text) return getFrameTargets();

  const style = getComputedStyle(element);
  const key = `${text}|${width}|${height}|${style.font}|${style.textAlign}`;
  const cached = glyphCache.get(element);
  if (cached?.key === key) return cached.points;

  const mask = document.createElement("canvas");
  mask.width = width;
  mask.height = height;
  const context = mask.getContext("2d", { willReadFrequently: true });
  if (!context) return getFrameTargets();

  context.font = style.font || `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  context.textBaseline = "top";
  context.textAlign = style.textAlign === "center" ? "center" : style.textAlign === "right" ? "right" : "left";
  const fontSize = Number.parseFloat(style.fontSize) || 16;
  const lineHeight = Number.parseFloat(style.lineHeight) || fontSize * 1.15;
  const lines = wrapText(context, text, width);
  const contentHeight = lines.length * lineHeight;
  const firstY = Math.max(0, (height - contentHeight) / 2);

  lines.forEach((line, index) => {
    const x = context.textAlign === "center" ? width / 2 : context.textAlign === "right" ? width : 0;
    context.fillText(line, x, firstY + index * lineHeight, width);
  });

  const pixels = context.getImageData(0, 0, width, height).data;
  const stride = Math.max(2, Math.ceil(Math.sqrt((width * height) / 9000)));
  const points: GlyphPoint[] = [];
  for (let y = 0; y < height; y += stride) {
    for (let x = 0; x < width; x += stride) {
      if (pixels[(y * width + x) * 4 + 3] > 72) points.push({ x: x / width, y: y / height });
    }
  }

  const limit = window.innerWidth < 640 ? 250 : 480;
  const sampled = points.length > limit
    ? Array.from({ length: limit }, (_, index) => points[Math.floor((index * points.length) / limit)])
    : points;
  const targets = sampled.length ? sampled : getFrameTargets();
  glyphCache.set(element, { key, points: targets });
  return targets;
}
