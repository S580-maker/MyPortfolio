/** Static, lightweight robot used when WebGL is unavailable or the 3D scene fails. */
export default function RobotFallback() {
  return (
    <div aria-hidden className="pointer-events-none fixed right-2 top-20 z-30 w-14 sm:right-4 sm:top-24 sm:w-20 lg:right-6 lg:top-28 lg:w-24">
      <svg viewBox="0 0 120 130" className="drop-shadow-[0_10px_14px_rgba(17,17,17,0.18)]">
        <ellipse cx="60" cy="118" rx="22" ry="4" fill="#111" opacity=".12" />
        <rect x="14" y="62" width="10" height="34" rx="5" fill="#F7F2E8" stroke="#111" strokeWidth="2" />
        <rect x="96" y="62" width="10" height="34" rx="5" fill="#F7F2E8" stroke="#111" strokeWidth="2" />
        <path d="M101 76 L110 87 L113 84 L117 91" fill="none" stroke="#111" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M114 89 L118 91 L116 96" fill="none" stroke="#D9541E" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M119 88 L120 85 M119 96 L120 98" fill="none" stroke="#D9541E" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="20" y="20" width="80" height="78" rx="38" fill="#F7F2E8" stroke="#111" strokeWidth="2" />
        <rect x="30" y="38" width="60" height="32" rx="16" fill="#111" />
        <circle cx="47" cy="54" r="5" fill="#D9541E" />
        <circle cx="73" cy="54" r="5" fill="#D9541E" />
        <circle cx="60" cy="84" r="4" fill="#D9541E" />
        <path d="M70 20 L74 8" stroke="#111" strokeWidth="2" strokeLinecap="round" />
        <circle cx="74.5" cy="6.5" r="3" fill="#D9541E" />
      </svg>
    </div>
  );
}
