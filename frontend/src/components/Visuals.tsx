// Küçük görsel parçalar: kesir modeli, sınıf köprüsü, yol haritası.
import type { IlgiAlani } from "../types";

/** Teşhis sorularındaki görsel kesir modeli: daire (pasta) ya da şerit. */
export function KesirModeli({ tip, parca, boyali }: { tip: "daire" | "serit"; parca: number; boyali: number }) {
  const etiket = `${parca} eşit parçadan ${boyali} tanesi boyalı`;
  if (tip === "serit") {
    const g = 300 / parca;
    return (
      <svg className="kesir-modeli" viewBox="0 0 304 54" role="img" aria-label={etiket}>
        {Array.from({ length: parca }, (_, i) => (
          <rect
            key={i}
            x={2 + i * g}
            y={2}
            width={g}
            height={50}
            fill={i < boyali ? "#4BB3EE" : "#FFFFFF"}
            stroke="#1D2B3A"
            strokeWidth={2}
          />
        ))}
      </svg>
    );
  }
  const r = 48;
  const dilim = (i: number) => {
    const a0 = (i / parca) * 2 * Math.PI - Math.PI / 2;
    const a1 = ((i + 1) / parca) * 2 * Math.PI - Math.PI / 2;
    const [x0, y0, x1, y1] = [52 + r * Math.cos(a0), 52 + r * Math.sin(a0), 52 + r * Math.cos(a1), 52 + r * Math.sin(a1)];
    return `M52 52 L${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1} Z`;
  };
  return (
    <svg className="kesir-modeli kesir-modeli--daire" viewBox="0 0 104 104" role="img" aria-label={etiket}>
      {Array.from({ length: parca }, (_, i) => (
        <path key={i} d={dilim(i)} fill={i < boyali ? "#F6C445" : "#FFFFFF"} stroke="#1D2B3A" strokeWidth={2} />
      ))}
    </svg>
  );
}

/** Sınıfın ortak köprüsü: her başarılı ikili bir taş ekler. */
export function SinifKoprusu({ tas, hedef, kucuk = false }: { tas: number; hedef: number; kucuk?: boolean }) {
  const genislik = 560;
  const taslar = Array.from({ length: hedef }, (_, i) => {
    const t = (i + 0.5) / hedef;
    const x = 40 + t * (genislik - 80);
    const y = 150 - Math.sin(t * Math.PI) * 90;
    const aci = Math.cos(t * Math.PI) * -32;
    return { x, y, aci, dolu: i < tas };
  });
  return (
    <figure className={`sinif-koprusu${kucuk ? " sinif-koprusu--kucuk" : ""}`}>
      <svg viewBox={`0 0 ${genislik} 200`} role="img" aria-label={`Sınıf köprüsü: ${hedef} taştan ${tas} tanesi yerinde`}>
        <path d={`M0 170 Q 40 150 60 190 L0 200 Z`} fill="#0B877D" />
        <path d={`M${genislik} 170 Q ${genislik - 40} 150 ${genislik - 60} 190 L${genislik} 200 Z`} fill="#0B877D" />
        <path d={`M30 196 C 150 175 410 175 530 196`} stroke="#BFE6FA" strokeWidth={14} fill="none" strokeLinecap="round" />
        {taslar.map((s, i) => (
          <g key={i} transform={`translate(${s.x} ${s.y}) rotate(${s.aci})`}>
            <rect
              x={-26}
              y={-18}
              width={52}
              height={36}
              rx={8}
              fill={s.dolu ? (i % 2 ? "#FF5A1F" : "#F6C445") : "transparent"}
              stroke={s.dolu ? "#1D2B3A" : "#8A98A8"}
              strokeWidth={s.dolu ? 2.5 : 2}
              strokeDasharray={s.dolu ? undefined : "6 5"}
            />
          </g>
        ))}
      </svg>
      <figcaption>
        {tas >= hedef ? "Köprü tamamlandı. Sınıf etkinliği açıldı." : `${hedef} taştan ${tas} tanesi yerinde`}
      </figcaption>
    </figure>
  );
}

const DURAKLAR: Record<IlgiAlani, string[]> = {
  trenler: ["Keşif garı", "Isınma istasyonu", "Ders köprüsü", "Sınıf meydanı"],
  uzay: ["Fırlatma rampası", "Isınma yörüngesi", "Ders köprüsü", "Sınıf istasyonu"],
  hayvanlar: ["Keşif ormanı", "Isınma çayırı", "Ders köprüsü", "Sınıf vadisi"],
  blok_dunyasi: ["Keşif kulübesi", "Isınma kalesi", "Ders köprüsü", "Sınıf şehri"],
};

/** Öğrencinin kendi yol haritası: aşamalar temaya göre durak olarak görünür. */
export function YolHaritasi({ tema, asama, sade }: { tema: IlgiAlani; asama: number; sade: boolean }) {
  const duraklar = DURAKLAR[tema] ?? DURAKLAR.trenler;
  return (
    <ol className={`yol-haritasi${sade ? " yol-haritasi--sade" : ""}`} aria-label="Yol haritam">
      {duraklar.map((ad, i) => {
        const durum = i < asama ? "gecildi" : i === asama ? "burada" : "sirada";
        return (
          <li key={ad} className={`durak durak--${durum}`} aria-current={durum === "burada" ? "step" : undefined}>
            <span className="durak__nokta" aria-hidden="true" />
            <span className="durak__ad">{ad}</span>
            {durum === "burada" && <span className="durak__not">Buradasın</span>}
          </li>
        );
      })}
    </ol>
  );
}

export const TEMA_ADI: Record<IlgiAlani, string> = {
  trenler: "Trenler",
  uzay: "Uzay",
  hayvanlar: "Hayvanlar",
  blok_dunyasi: "Blok dünyası",
};

/** Skoru Türkçe ondalık virgülle yazar: 0,40 */
export function skorYaz(skor: number) {
  return skor.toFixed(2).replace(".", ",");
}

export function skorSinifi(skor: number) {
  if (skor < 0.5) return "skor--acik";
  if (skor >= 0.75) return "skor--guclu";
  return "skor--orta";
}
