import type { ReactNode } from "react";

interface Props {
  id: string;
  children: ReactNode;
  className?: string;
  label: string;
}

export default function Section({ id, children, className = "", label }: Props) {
  return (
    <section id={id} data-build-section={id} aria-label={label} className={`relative ${className}`}>
      <div className="mx-auto max-w-5xl px-6 py-16 md:px-10 md:py-20">{children}</div>
    </section>
  );
}
