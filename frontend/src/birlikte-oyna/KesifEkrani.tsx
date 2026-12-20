import { useCallback, useState } from "react";
import { api } from "../api";
import type { KesifHikayesi } from "../types";
import { usePolling } from "../usePolling";
import { HazirimDugmesi, sonrakiAsamaMetni } from "./HazirimDugmesi";

const IKON: Record<KesifHikayesi["kareler"][number]["ikon"], string> = {
  tercih: "🎨",
  arkadas: "🧩",
  mola: "⏸️",
  harita: "🗺️",
};

/**
 * Aşama 0: Keşif. Öğrenci henüz akranla eşleşmez; akışı dört karelik bir hikayeyle tanır.
 * Kareler tek tek ilerler (öngörülebilir, sürprizsiz); sonunda "Keşfi tamamladım" ve "Hazırım".
 */
export function KesifEkrani({ ogrenciId, onDegisti }: { ogrenciId: string; onDegisti: () => void }) {
  const sorgu = usePolling(useCallback(() => api.kesif(ogrenciId), [ogrenciId]), 3000, ogrenciId);
  const [kare, setKare] = useState(0);
  const [bekliyor, setBekliyor] = useState(false);
  const h = sorgu.veri;

  if (!h) return <p className="adim-karti">Keşif hazırlanıyor</p>;

  const tamamla = async () => {
    setBekliyor(true);
    try {
      sorgu.setVeri(await api.kesifTamam(ogrenciId));
      onDegisti();
    } finally {
      setBekliyor(false);
    }
  };

  const k = h.kareler[kare];
  const son = kare === h.kareler.length - 1;

  return (
    <section className="adim-karti kesif" aria-labelledby={`kesif-${ogrenciId}`}>
      <h3 id={`kesif-${ogrenciId}`}>Keşif: bir oturum nasıl geçer?</h3>
      <p className="sure-bilgisi">Bugün arkadaşınla oyun yok. Önce akışı birlikte tanıyalım.</p>

      <ol className="kesif__noktalar" aria-label="Hikaye kareleri">
        {h.kareler.map((x, i) => (
          <li key={x.no}>
            <button
              type="button"
              className={`kesif__nokta${i === kare ? " kesif__nokta--aktif" : ""}${i < kare ? " kesif__nokta--goruldu" : ""}`}
              aria-current={i === kare ? "step" : undefined}
              aria-label={`${x.no}. kare: ${x.baslik}`}
              onClick={() => setKare(i)}
            >
              {x.no}
            </button>
          </li>
        ))}
      </ol>

      <div className="kesif__kare" aria-live="polite">
        <span className="kesif__ikon" aria-hidden="true">
          {IKON[k.ikon]}
        </span>
        <div>
          <h4>
            {k.no}. {k.baslik}
          </h4>
          <p>{k.metin}</p>
        </div>
      </div>

      <div className="dugme-sirasi">
        <button type="button" className="dugme dugme--sessiz dugme--kucuk" disabled={kare === 0} onClick={() => setKare(kare - 1)}>
          Önceki
        </button>
        {!son ? (
          <button type="button" className="dugme dugme--kucuk" onClick={() => setKare(kare + 1)}>
            Sonraki
          </button>
        ) : !h.kesif_tamam ? (
          <button type="button" className="dugme dugme--ana dugme--kucuk" disabled={bekliyor} onClick={tamamla}>
            Keşfi tamamladım
          </button>
        ) : null}
      </div>

      {son && (
        <p className="hazirlik-baglantisi">
          İstersen önce prova arkadaşıyla deneyebilirsin.{" "}
          <a className="dugme dugme--sessiz dugme--kucuk" href="#hazirlik">
            Hazırlık köşesinde dene
          </a>
        </p>
      )}

      {h.kesif_tamam && (
        <>
          <p className="panel-uyarisi panel-uyarisi--olumlu">Keşfi tamamladın. {h.sonraki}</p>
          <HazirimDugmesi ogrenciId={ogrenciId} hazirim={h.hazirim} sonrakiAsama={sonrakiAsamaMetni(0)} onDegisti={() => { sorgu.yenile(); onDegisti(); }} />
        </>
      )}
    </section>
  );
}
