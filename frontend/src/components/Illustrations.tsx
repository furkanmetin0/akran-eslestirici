// Ana sayfanın özgün çizimleri. Ana sahne: tepede birleşen dört kesir parçası
// (her öğrenci bütüne bir parça getirir). Hepsi süs amaçlıdır, ekran okuyucudan gizlenir.

/** KöprüAçık işareti: beş renkli taştan bir köprü kemeri. */
export function Logo({ boyut = 44 }: { boyut?: number }) {
  const taslar = ["#ff6b4a", "#f9c63c", "#4cc38a", "#3d7fe6", "#8f6ff0"];
  return (
    <svg width={boyut} height={boyut} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      {taslar.map((renk, i) => {
        const a0 = Math.PI - (i * Math.PI) / 5;
        const a1 = Math.PI - ((i + 1) * Math.PI) / 5;
        const r1 = 21;
        const r0 = 11;
        const n = (a: number, r: number) => `${24 + r * Math.cos(a)} ${34 - r * Math.sin(a)}`;
        return (
          <path
            key={renk}
            d={`M${n(a0 - 0.04, r0)} L${n(a0 - 0.04, r1)} A${r1} ${r1} 0 0 1 ${n(a1 + 0.04, r1)} L${n(a1 + 0.04, r0)} A${r0} ${r0} 0 0 0 ${n(a0 - 0.04, r0)} Z`}
            fill={renk}
          />
        );
      })}
      <rect x="2" y="36" width="44" height="5" rx="2.5" fill="#232a6b" />
    </svg>
  );
}

/** Daire dilimi yolu (cx, cy merkezli, a0'dan a1'e derece). */
function dilim(cx: number, cy: number, r: number, a0: number, a1: number) {
  const n = (a: number) => {
    const rad = ((a - 90) * Math.PI) / 180;
    return `${(cx + r * Math.cos(rad)).toFixed(1)} ${(cy + r * Math.sin(rad)).toFixed(1)}`;
  };
  return `M${cx} ${cy} L${n(a0)} A${r} ${r} 0 0 1 ${n(a1)} Z`;
}

export function HeroSahnesi() {
  const cx = 330;
  const cy = 200;
  const r = 92;
  const parcalar = [
    { a0: 0, a1: 90, renk: "#f9c63c", dx: 0, dy: 0, tx: 38, ty: -26 },
    { a0: 90, a1: 180, renk: "#ff6b4a", dx: 0, dy: 0, tx: 30, ty: 52 },
    { a0: 180, a1: 270, renk: "#4cc38a", dx: 0, dy: 0, tx: -64, ty: 52 },
    { a0: 270, a1: 360, renk: "#3d7fe6", dx: -34, dy: -26, tx: -72, ty: -26 },
  ];
  return (
    <svg className="hero-sahnesi" viewBox="0 0 620 340" aria-hidden="true" focusable="false">
      {/* güneş ve bulutlar */}
      <g className="hero-sahnesi__gunes">
        <circle cx="548" cy="70" r="30" fill="#ffd75e" />
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4;
          return (
            <line
              key={i}
              x1={548 + 40 * Math.cos(a)}
              y1={70 + 40 * Math.sin(a)}
              x2={548 + 52 * Math.cos(a)}
              y2={70 + 52 * Math.sin(a)}
              stroke="#ffd75e"
              strokeWidth="6"
              strokeLinecap="round"
            />
          );
        })}
      </g>
      <path d="M64 84c0-14 12-24 26-22 6-12 26-14 34 0 14-2 24 8 22 22Z" fill="#fff" opacity="0.9" />
      <path d="M392 52c0-10 9-17 19-15 5-9 19-10 25 0 10-1 17 6 16 15Z" fill="#fff" opacity="0.85" />

      {/* gölge */}
      <ellipse cx={cx - 6} cy="316" rx="128" ry="15" fill="#6fb35f" opacity="0.4" />

      {/* kesir parçaları: üçü yerinde, dördüncüsü yerine geliyor */}
      <circle cx={cx} cy={cy} r={r} fill="#fff" stroke="#d6dff1" strokeWidth="4" strokeDasharray="8 8" />
      {parcalar.map((p, i) => (
        <g key={i} className={p.dx ? "hero-sahnesi__gelen" : undefined} transform={`translate(${p.dx} ${p.dy})`}>
          <path d={dilim(cx, cy, r, p.a0, p.a1)} fill={p.renk} stroke="#fff" strokeWidth="6" strokeLinejoin="round" />
          <text x={cx + p.tx} y={cy + p.ty} className="hero-sahnesi__kesir">
            1/4
          </text>
        </g>
      ))}

      {/* süsler */}
      <path
        d="M196 74c-8-12-28-6-24 10 2 9 14 16 24 24 10-8 22-15 24-24 4-16-16-22-24-10Z"
        fill="none"
        stroke="#ff7b9c"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path
        d="m474 128 7 14 15 2-11 10 3 15-14-7-13 7 3-15-11-10 15-2Z"
        fill="#f9c63c"
        stroke="#f2b51c"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M120 170c10-8 20 8 30 0s20 8 30 0" fill="none" stroke="#8f6ff0" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

/** Hero'nun altındaki, sayfa genişliğinde iki katlı yeşil tepe. */
export function HeroTepe() {
  return (
    <svg className="hero__tepe" viewBox="0 0 1440 170" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d="M0 120C260 40 520 30 760 70S1180 130 1440 60V170H0Z" fill="#c4e6ad" />
      <path d="M0 150C300 96 640 92 900 118S1260 150 1440 118V170H0Z" fill="#a6d78d" />
      <path d="M0 160C360 140 800 138 1100 150S1360 166 1440 160V170H0Z" fill="#f3f8ff" />
      <g fill="#78c27a">
        <circle cx="70" cy="118" r="30" />
        <circle cx="108" cy="104" r="36" />
        <circle cx="146" cy="122" r="24" />
        <circle cx="1350" cy="84" r="28" />
        <circle cx="1388" cy="74" r="34" />
      </g>
    </svg>
  );
}

/** Başlıkların yanındaki küçük vurgu çizgileri. */
export function Isiltilar({ ters = false }: { ters?: boolean }) {
  return (
    <svg className={`isiltilar${ters ? " isiltilar--ters" : ""}`} width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
      <g stroke="#f9b21e" strokeWidth="4" strokeLinecap="round">
        <path d="M4 6l6 4" />
        <path d="M3 15h8" />
        <path d="M4 23l6-4" />
      </g>
    </svg>
  );
}

/* ---------- "Bugün birlikte ne yapalım?" kart ikonları ---------- */

export function PaletIkonu() {
  return (
    <svg viewBox="0 0 96 80" aria-hidden="true">
      <path d="M48 8C24 8 8 24 8 42c0 16 12 26 26 26 8 0 8-6 6-10s0-9 7-9h10c16 0 31-6 31-20C88 16 70 8 48 8Z" fill="#fbe6c4" stroke="#e2bf86" strokeWidth="3" />
      <circle cx="28" cy="38" r="7" fill="#ff6b4a" />
      <circle cx="40" cy="22" r="7" fill="#f9c63c" />
      <circle cx="60" cy="22" r="7" fill="#4cc38a" />
      <circle cx="72" cy="36" r="7" fill="#3d7fe6" />
      <path d="M58 58 86 22" stroke="#6b4a2f" strokeWidth="6" strokeLinecap="round" />
      <path d="M58 58l-6 8c4 1 8-1 9-5Z" fill="#232a6b" />
    </svg>
  );
}

export function SekillerIkonu() {
  return (
    <svg viewBox="0 0 96 80" aria-hidden="true">
      <circle cx="28" cy="22" r="14" fill="#f9c63c" />
      <path d="M70 6 88 36H52Z" fill="#4cc38a" strokeLinejoin="round" />
      <rect x="16" y="46" width="22" height="22" rx="4" fill="#ff7d5c" />
      <rect x="58" y="46" width="22" height="22" rx="4" fill="#3d7fe6" />
    </svg>
  );
}

export function KesirIkonu() {
  return (
    <svg viewBox="0 0 96 80" aria-hidden="true">
      <circle cx="34" cy="40" r="26" fill="#fff" stroke="#b9a6f3" strokeWidth="3" />
      <path d={dilim(34, 40, 26, 0, 135)} fill="#8f6ff0" />
      {[45, 90, 135, 180, 225, 270, 315, 360].map((a) => (
        <path key={a} d={dilim(34, 40, 26, a - 0.01, a)} stroke="#fff" strokeWidth="2.5" fill="none" />
      ))}
      <text x="66" y="38" className="ikon-kesir">3</text>
      <path d="M64 44h20" stroke="#232a6b" strokeWidth="3.5" strokeLinecap="round" />
      <text x="66" y="68" className="ikon-kesir">8</text>
    </svg>
  );
}

export function KitapIkonu() {
  return (
    <svg viewBox="0 0 96 80" aria-hidden="true">
      <path d="M8 18c14-4 28-2 40 6 12-8 26-10 40-6v48c-14-4-28-2-40 6-12-8-26-10-40-6Z" fill="#3d7fe6" />
      <path d="M12 16c12-3 25-1 36 6v46c-11-7-24-9-36-6Z" fill="#fff" stroke="#c8d6f2" strokeWidth="2" />
      <path d="M84 16c-12-3-25-1-36 6v46c11-7 24-9 36-6Z" fill="#fff" stroke="#c8d6f2" strokeWidth="2" />
      <g stroke="#9fb3db" strokeWidth="2.5" strokeLinecap="round">
        <path d="M20 28c7-1 14 0 21 3M20 37c7-1 14 0 21 3M20 46c7-1 14 0 21 3" />
        <path d="M76 28c-7-1-14 0-21 3M76 37c-7-1-14 0-21 3M76 46c-7-1-14 0-21 3" />
      </g>
    </svg>
  );
}

/* ---------- "Arkadaşlarınla birlikte" kart resimleri ---------- */

export function HaritaResmi() {
  return (
    <svg viewBox="0 0 200 110" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="200" height="110" fill="#cfe6fb" />
      <path d="M0 80c40-16 80-18 120-10s60 4 80-2v42H0Z" fill="#a9db8f" />
      <path d="M58 20 100 30v62l-42-10Z" fill="#fff" stroke="#9fb3db" strokeWidth="2" />
      <path d="M100 30l42-10v62l-42 10Z" fill="#fdf1d6" stroke="#9fb3db" strokeWidth="2" strokeDasharray="5 4" />
      <path d="M66 70c10-8 18-26 30-24" stroke="#ff6b4a" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeDasharray="1 7" />
      <path d="M104 48c12 2 20-10 30-6" stroke="#3d7fe6" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeDasharray="1 7" />
      <circle cx="100" cy="46" r="6" fill="#f9c63c" stroke="#232a6b" strokeWidth="2" />
    </svg>
  );
}

export function YapbozResmi() {
  const parca = (x: number, y: number, renk: string, don = 0) => (
    <path
      transform={`translate(${x} ${y}) rotate(${don} 20 20)`}
      d="M0 8h12a6 6 0 1 1 12 0h12v12a6 6 0 1 0 0 12v8H24a6 6 0 1 0-12 0H0V28a6 6 0 1 1 0-12Z"
      fill={renk}
      stroke="#fff"
      strokeWidth="2.5"
    />
  );
  return (
    <svg viewBox="0 0 200 110" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="200" height="110" fill="#d8eefc" />
      {parca(40, 30, "#f9c63c", -8)}
      {parca(78, 22, "#4cc38a", 6)}
      {parca(112, 34, "#ff6b4a", -4)}
      {parca(72, 58, "#3d7fe6", 10)}
      {parca(118, 64, "#8f6ff0", -12)}
    </svg>
  );
}

export function KopruResmi() {
  return (
    <svg viewBox="0 0 200 110" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="200" height="110" fill="#cfe6fb" />
      <path d="M0 86h200v24H0Z" fill="#7cc4f0" />
      <path d="M0 74c20 0 30 12 30 24H0ZM200 74c-20 0-30 12-30 24h30Z" fill="#a9db8f" />
      {Array.from({ length: 7 }, (_, i) => {
        const a0 = Math.PI - (i * Math.PI) / 7;
        const a1 = Math.PI - ((i + 1) * Math.PI) / 7;
        const n = (a: number, r: number) => `${100 + r * Math.cos(a)} ${92 - r * Math.sin(a) * 0.8}`;
        const renk = ["#ff6b4a", "#f9c63c", "#4cc38a", "#3d7fe6", "#8f6ff0", "#f9c63c", "#ff6b4a"][i];
        return (
          <path
            key={i}
            d={`M${n(a0 - 0.03, 44)} L${n(a0 - 0.03, 66)} L${n(a1 + 0.03, 66)} L${n(a1 + 0.03, 44)} Z`}
            fill={i < 5 ? renk : "#fff"}
            stroke={i < 5 ? "#fff" : "#9fb3db"}
            strokeWidth="2"
            strokeDasharray={i < 5 ? undefined : "4 3"}
          />
        );
      })}
    </svg>
  );
}

/* ---------- Duygu yüzleri ---------- */

export type Duygu = "mutlu" | "sakin" | "endiseli" | "uzgun";

const YUZ_RENK: Record<Duygu, [string, string]> = {
  mutlu: ["#7fdc8a", "#45b866"],
  sakin: ["#8fc8ff", "#4f97e8"],
  endiseli: ["#ffd666", "#f3b324"],
  uzgun: ["#c7a6ff", "#9369ea"],
};

export function Yuz({ duygu }: { duygu: Duygu }) {
  const [acik, koyu] = YUZ_RENK[duygu];
  const id = `yuz-${duygu}`;
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <defs>
        <radialGradient id={id} cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor={acik} />
          <stop offset="1" stopColor={koyu} />
        </radialGradient>
      </defs>
      <circle cx="40" cy="40" r="34" fill={`url(#${id})`} />
      <g stroke="#232a6b" strokeWidth="3.5" strokeLinecap="round" fill="none">
        {duygu === "sakin" ? (
          <>
            <path d="M24 34c3 3 7 3 10 0M46 34c3 3 7 3 10 0" />
            <path d="M30 50c6 5 14 5 20 0" />
          </>
        ) : (
          <>
            <circle cx="29" cy="34" r="2.5" fill="#232a6b" stroke="none" />
            <circle cx="51" cy="34" r="2.5" fill="#232a6b" stroke="none" />
            {duygu === "mutlu" && <path d="M26 46c7 9 21 9 28 0" />}
            {duygu === "endiseli" && (
              <>
                <path d="M22 26l9-3M58 26l-9-3" />
                <path d="M29 54c6-5 16-5 22 0" />
              </>
            )}
            {duygu === "uzgun" && (
              <>
                <path d="M22 29l9-4M58 29l-9-4" />
                <path d="M28 56c7-8 17-8 24 0" />
              </>
            )}
          </>
        )}
      </g>
    </svg>
  );
}
