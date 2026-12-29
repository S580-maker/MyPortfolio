import type { ReactNode } from "react";

export default function Button({ href, children, variant = "primary" }: { href: string; children: ReactNode; variant?: "primary" | "ghost" }) {
  const style =
    variant === "primary"
      ? "bg-burnt text-ink hover:bg-ink hover:text-cream"
      : "border border-ink text-ink hover:bg-ink hover:text-cream";
  return (
    <a
      href={href}
      data-interactive
      className={`group inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-full px-5 py-3 text-sm font-semibold transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0 ${style}`}
    >
      {children}
      <span aria-hidden className="ml-2 inline-block transition-transform duration-300 group-hover:translate-x-0.5">→</span>
    </a>
  );
}
