import { site } from "@/data/site";
import ReplayIntro from "./ReplayIntro";

export default function Footer() {
  return (
    <footer className="border-t border-line px-6 pt-8 pb-24 md:px-10 md:pb-12">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 text-sm text-ink-soft sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} {site.name}</p>
        <p className="font-mono text-xs">Built by Stephen Obodai · <ReplayIntro /></p>
      </div>
    </footer>
  );
}
