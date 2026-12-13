"use client";
export default function ReplayIntro() {
  return (
    <button
      type="button"
      data-interactive
      className="underline decoration-line underline-offset-4 hover:decoration-ink"
      onClick={() => {
        window.location.assign(window.location.pathname);
      }}
    >
      Replay construction
    </button>
  );
}
