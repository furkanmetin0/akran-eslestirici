/** Sayfa zemini: açık gökyüzü, birkaç yumuşak bulut. Sade görünümde düz renk. */
export function Background({ sade }: { sade: boolean }) {
  if (sade) return <div className="arka-plan arka-plan--sade" aria-hidden="true" />;
  return (
    <div className="arka-plan" aria-hidden="true">
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMin slice">
        <defs>
          <linearGradient id="gokyuzu" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#cfe5fb" />
            <stop offset="0.55" stopColor="#e9f3fe" />
            <stop offset="1" stopColor="#f7fbff" />
          </linearGradient>
        </defs>
        <rect width="1440" height="900" fill="url(#gokyuzu)" />
        <g fill="#fff" opacity="0.75">
          <path d="M880 230c0-22 18-38 40-34 9-18 40-21 52 0 22-3 37 12 34 34Z" />
          <path d="M1180 120c0-16 14-28 30-25 7-14 30-16 39 0 16-2 27 9 25 25Z" />
          <path d="M760 70c0-12 10-20 22-18 5-10 22-11 28 0 12-1 20 7 18 18Z" />
        </g>
      </svg>
    </div>
  );
}
