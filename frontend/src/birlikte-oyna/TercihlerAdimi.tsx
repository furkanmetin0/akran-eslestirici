import { type ReactNode, useCallback } from "react";
import { api } from "../api";
import type { IlgiAlani, Iletisim, Ogrenci, TercihProfili } from "../types";
import { usePolling } from "../usePolling";
import { TEMA_ADI, YolHaritasi } from "../components/Visuals";

const ILETISIM: { deger: Iletisim; ad: string }[] = [
  { deger: "yazili", ad: "Yazarak" },
  { deger: "hazir_cumle", ad: "Hazır cümlelerle" },
  { deger: "emoji", ad: "Emojiyle" },
  { deger: "sozlu", ad: "Konuşarak" },
];

const TEMALAR: IlgiAlani[] = ["trenler", "uzay", "hayvanlar", "blok_dunyasi"];

export function TercihlerAdimi({
  ogrenci,
  onDegistir,
  onDevam,
  ek,
}: {
  ogrenci: Ogrenci;
  onDegistir: (t: TercihProfili) => void;
  onDevam: () => void;
  /** Yol haritasının altına eklenecek içerik (kademeli öğrencide "Hazırım" düğmesi). */
  ek?: ReactNode;
}) {
  const t = ogrenci.tercih_profili;
  // Seçimlerin oturumda neyi değiştirdiğini backend açıklar; tercih değişince yeniden sorulur.
  const anahtar = `${ogrenci.id}-${JSON.stringify(t)}`;
  const ozet = usePolling(useCallback(() => api.tercihOzeti(ogrenci.id), [ogrenci.id]), 4000, anahtar);
  const asama = ogrenci.kademeli_program.aktif ? ogrenci.kademeli_program.asama : 3;
  const id = ogrenci.id;

  return (
    <section className="adim-karti" aria-labelledby={`tercih-${id}`}>
      <h3 id={`tercih-${id}`}>Benim tercihlerim</h3>

      <div className="tercih-satiri">
        <span className="tercih-satiri__ad" id={`sade-${id}`}>
          Sade görünüm
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={t.sade_mod}
          aria-labelledby={`sade-${id}`}
          className="anahtar"
          onClick={() => onDegistir({ ...t, sade_mod: !t.sade_mod })}
        >
          <span className="anahtar__top" />
          <span className="anahtar__yazi">{t.sade_mod ? "Açık" : "Kapalı"}</span>
        </button>
      </div>

      <fieldset className="tercih-grubu">
        <legend>Arkadaşımla nasıl konuşmak isterim?</legend>
        <div className="secim-dugmeleri">
          {ILETISIM.map((s) => (
            <button
              key={s.deger}
              type="button"
              className="secim"
              aria-pressed={t.iletisim === s.deger}
              onClick={() => onDegistir({ ...t, iletisim: s.deger })}
            >
              {s.ad}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="tercih-grubu">
        <legend>Dünyamı seçiyorum</legend>
        <div className="secim-dugmeleri">
          {TEMALAR.map((tema) => (
            <button
              key={tema}
              type="button"
              className="secim"
              aria-pressed={t.ilgi_alani === tema}
              onClick={() => onDegistir({ ...t, ilgi_alani: tema })}
            >
              {TEMA_ADI[tema]}
            </button>
          ))}
        </div>
      </fieldset>

      <YolHaritasi tema={t.ilgi_alani} asama={asama} sade={t.sade_mod} />
      {ek}

      {ozet.veri && (
        <div className="etki-listesi">
          <h4>Bu seçimler ne değiştirir?</h4>
          <ul>
            {ozet.veri.etkiler.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <button type="button" className="dugme dugme--ana" onClick={onDevam}>
        Bugün ne yapacağımızı göster
      </button>
    </section>
  );
}
