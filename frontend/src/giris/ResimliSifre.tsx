import { RESIMLER } from "./metinler";

/**
 * Resimli şifre: 9 resimden 3'ü sırayla seçilir. Seçilenler yukarıda sırayla durur.
 * Süre, sayaç ya da kırmızı uyarı yoktur.
 */
export function ResimliSifre({
  havuz,
  secilen,
  onDegis,
  buyuk = false,
}: {
  havuz: string[];
  secilen: string[];
  onDegis: (s: string[]) => void;
  buyuk?: boolean;
}) {
  const dolu = secilen.length >= 3;
  return (
    <div className={`resimli-sifre${buyuk ? " resimli-sifre--buyuk" : ""}`}>
      <ol className="resimli-sifre__secilen" aria-label="Seçtiğin resimler">
        {[0, 1, 2].map((i) => {
          const r = secilen[i] ? RESIMLER[secilen[i]] : null;
          return (
            <li key={i} className={`resimli-sifre__yuva${r ? " resimli-sifre__yuva--dolu" : ""}`}>
              <span className="resimli-sifre__sira">{i + 1}</span>
              {r ? (
                <span className="resimli-sifre__simge" role="img" aria-label={r.ad}>
                  {r.simge}
                </span>
              ) : (
                <span className="gorunmez">Boş</span>
              )}
            </li>
          );
        })}
      </ol>

      <div className="resimli-sifre__izgara" role="group" aria-label="Resimler">
        {havuz.map((id) => {
          const r = RESIMLER[id] ?? { ad: id, simge: "•" };
          return (
            <button
              key={id}
              type="button"
              className="resim-dugmesi"
              disabled={dolu}
              onClick={() => onDegis([...secilen, id])}
            >
              <span className="resim-dugmesi__simge" aria-hidden="true">
                {r.simge}
              </span>
              <span className="resim-dugmesi__ad">{r.ad}</span>
            </button>
          );
        })}
      </div>

      <div className="dugme-sirasi">
        <button
          type="button"
          className="dugme dugme--sessiz"
          disabled={secilen.length === 0}
          onClick={() => onDegis(secilen.slice(0, -1))}
        >
          Sil
        </button>
        <button type="button" className="dugme dugme--sessiz" disabled={secilen.length === 0} onClick={() => onDegis([])}>
          Baştan başla
        </button>
      </div>
    </div>
  );
}
