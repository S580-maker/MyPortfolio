import { LEVEL_LABEL, type Level } from "@/lib/levels";

export function LevelDot({ level }: { level: Level }) {
  const base = "inline-block size-2.5 shrink-0 rounded-full border border-ink";
  const style =
    level === "experienced" ? "bg-ink"
    : level === "learning" ? "bg-[conic-gradient(var(--color-ink)_0_50%,transparent_0)]"
    : level === "exploring" ? "bg-transparent"
    : "border-dashed border-ink-soft bg-transparent";
  return <span aria-hidden className={`${base} ${style}`} />;
}

export default function StatusBadge({ level }: { level: Level }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1 font-mono text-[11px] text-ink">
      <LevelDot level={level} />
      {LEVEL_LABEL[level]}
    </span>
  );
}
