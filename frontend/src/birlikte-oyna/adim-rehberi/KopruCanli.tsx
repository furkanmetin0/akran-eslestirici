import type { KopruDurumu } from "../../types";

const ADIM_ADI: Record<string, string> = {
  M1: "Modelden kesri okuma",
  M2: "Denk kesirleri bulma",
  M3: "Kesirleri karşılaştırma",
  M4: "Günlük hayatta kesirler",
};

/** Adım 5 canlı verisi: köprünün doluluğu ve taşların hangi adımlardan geldiği. */
export function KopruCanli({ veri }: { veri: KopruDurumu }) {
  const enCok = Math.max(1, ...Object.values(veri.adim_dagilimi));
  return (
    <div className="canli-izgara">
      <div className="canli-kart">
        <h4>
          {veri.tas} / {veri.hedef} taş
        </h4>
        <div className="ilerleme ilerleme--kalin" aria-hidden="true">
          <div className="ilerleme__dolu" style={{ width: `${(veri.tas / veri.hedef) * 100}%` }} />
        </div>
        <p className="canli-kart__buyuk">{veri.mesaj}</p>
        <p className="kucuk-not">
          {veri.katki_veren_ogrenci} öğrenci katkı verdi.
          {!veri.tamamlandi && ` ${veri.kalan} taş kaldı.`}
        </p>
      </div>
      <div className="canli-kart">
        <h4>Taşlar hangi adımlardan geldi?</h4>
        <ul className="cubuk-listesi">
          {Object.entries(veri.adim_dagilimi).map(([adim, n]) => (
            <li key={adim}>
              <span className="cubuk-listesi__ad">{ADIM_ADI[adim] ?? adim}</span>
              <span className="cubuk-listesi__cubuk">
                <span style={{ width: `${(n / enCok) * 100}%` }} />
              </span>
              <span className="cubuk-listesi__sayi">{n}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
