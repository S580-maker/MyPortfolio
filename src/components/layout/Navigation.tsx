"use client";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { NAV_ITEMS } from "@/lib/constants";
import { site } from "@/data/site";
import { runThemeDroplet } from "@/animations/ThemeDroplet";

export default function Navigation() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const progressRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => {
      const bar = progressRef.current;
      if (!bar) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0})`;
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  useEffect(() => {
    const els = NAV_ITEMS.map((n) => document.getElementById(n.id)).filter(Boolean) as HTMLElement[];
    const updateActive = () => {
      const top = window.innerHeight * 0.45;
      const bottom = window.innerHeight * 0.5;
      const current = els.find((el) => {
        const bounds = el.getBoundingClientRect();
        return bounds.top < bottom && bounds.bottom > top;
      });
      setActive(current?.id ?? "");
    };
    const io = new IntersectionObserver(updateActive, { rootMargin: "-45% 0px -50% 0px" });
    els.forEach((el) => io.observe(el));
    window.addEventListener("resize", updateActive);
    updateActive();
    return () => {
      io.disconnect();
      window.removeEventListener("resize", updateActive);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const link = (id: string) =>
    `relative py-1 text-[13px] transition-colors hover:text-ink ${active === id ? "text-ink" : "text-ink-soft"}`;

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);

  const applyTheme = (next: "light" | "dark") => {
    setTheme(next);
    document.documentElement.dataset.theme = next;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", next === "dark" ? "#111111" : "#F3EEE3");
    try {
      localStorage.setItem("little-builder-theme", next);
    } catch {
      // The current page theme still changes when storage is unavailable.
    }
  };

  const toggleTheme = (event: MouseEvent<HTMLButtonElement>) => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    const rect = event.currentTarget.getBoundingClientRect();
    const started = runThemeDroplet(
      { x: rect.left + rect.width / 2, y: rect.bottom + 8 },
      next,
      () => applyTheme(next),
    );
    if (!started) applyTheme(next);
  };

  return (
    <header data-chrome className="fixed inset-x-0 top-0 z-[25] border-b border-line/70 bg-cream/85 backdrop-blur-sm">
      <nav aria-label="Primary" className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4 md:px-10">
        <a href="#hero" data-interactive className="font-display text-base font-semibold tracking-tight">
          {site.name}<span className="ml-2 hidden font-mono text-[11px] font-normal text-ink-soft xl:inline">/ Backend Developer</span>
        </a>
        <ul className="hidden items-center gap-4 lg:flex xl:gap-5">
          {NAV_ITEMS.map((n) => (
            <li key={n.id}>
              <a href={`#${n.id}`} data-interactive className={link(n.id)} aria-current={active === n.id ? "location" : undefined}>
                {n.label}
                {active === n.id && <span aria-hidden className="absolute -bottom-0.5 left-0 h-0.5 w-full bg-burnt" />}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="inline-flex min-h-10 items-center whitespace-nowrap rounded-full border border-line px-3 py-2 font-mono text-[11px] transition-colors hover:border-ink"
            onClick={toggleTheme}
            aria-label={`Theme: ${theme}. Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            aria-pressed={theme === "dark"}
            title="Toggle light and dark theme"
          >
            <span className={theme === "light" ? "font-bold text-ink underline decoration-burnt decoration-2 underline-offset-4" : "text-ink-soft"}>LIGHT</span>
            <span aria-hidden className="mx-1 text-ink-soft">/</span>
            <span className={theme === "dark" ? "font-bold text-ink underline decoration-burnt decoration-2 underline-offset-4" : "text-ink-soft"}>DARK</span>
          </button>
          <a href="#contact" className="hidden min-h-10 items-center whitespace-nowrap rounded-full bg-burnt px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-ink hover:text-cream sm:inline-flex">
            Hire me
          </a>
          <button
            type="button"
            className="inline-flex min-h-10 items-center whitespace-nowrap rounded-full border border-ink px-4 py-1.5 text-sm lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </nav>
      {open && (
        <ul id="mobile-menu" className="border-t border-line bg-cream px-6 pb-4 lg:hidden">
          {NAV_ITEMS.map((n) => (
            <li key={n.id} className="border-b border-line/70 last:border-0">
              <a href={`#${n.id}`} className="block py-3 text-lg" onClick={() => setOpen(false)}>
                {n.label}
              </a>
            </li>
          ))}
          <li className="pt-4">
            <a href="#contact" className="inline-flex rounded-full bg-burnt px-5 py-2.5 font-semibold text-ink" onClick={() => setOpen(false)}>
              Hire me
            </a>
          </li>
        </ul>
      )}
      <div
        ref={progressRef}
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-burnt"
        style={{ transform: "scaleX(0)" }}
      />
    </header>
  );
}
