import { useState } from "react";
import { Avatar } from "../components/Avatar";
import type { BugunPlani } from "../types";

/**
 * Öğretmen sınıfa açılmayı onayladıktan sonra öğrencinin gördüğü kart.
 * Yeni arkadaşı yalnızca iletişim tercihiyle tanıtır; "Tanıdık arkadaşıma dön" her zaman açıktır.
 */
export function YeniAsamaKarti({
  plan,
  onHazirim,
  onDon,
}: {
  plan: BugunPlani | null;
  onHazirim: () => void;
  onDon: () => Promise<void>;
}) {
  const [soruyor, setSoruyor] = useState(false);
  const [bekliyor, setBekliyor] = useState(false);
  const yeni = plan?.var && plan.yeni_arkadas ? plan : null;

  const don = async () => {
    setBekliyor(true);
    try {
      await onDon();
    } finally {
      setBekliyor(false);
      setSoruyor(false);
    }
  };

  return (
    <section className="yeni-asama yuzey" aria-labelledby="yeni-asama-baslik">
      <p className="ust-etiket">Yeni bir aşama açıldı</p>
      <h2 id="yeni-asama-baslik">Öğretmenin onayladı</h2>
      <p>Artık sınıftan arkadaşlarla da çalışabilirsin. Tanıdık arkadaşlarına dönmek de serbest.</p>
      {yeni && yeni.var && yeni.yeni_arkadas && (
        <div className="yeni-asama__tanit">
          <Avatar id={yeni.es} ad={yeni.es_ad} boyut={64} />
          <p>
            <b>Yeni arkadaşın: {yeni.es_ad}</b>
            <br />
            {yeni.yeni_arkadas.metin} {yeni.yeni_arkadas.tanit}
          </p>
        </div>
      )}
      {soruyor ? (
        <div className="asama-yolu__soru" role="group" aria-label="Tanıdık arkadaşa dönmeyi onayla">
          <p>Tanıdık arkadaşlarınla çalışmaya dönülsün mü? Açıklama yapman gerekmez.</p>
          <div className="dugme-sirasi">
            <button type="button" className="dugme dugme--ana dugme--kucuk" disabled={bekliyor} onClick={don}>
              Evet, dön
            </button>
            <button type="button" className="dugme dugme--sessiz dugme--kucuk" onClick={() => setSoruyor(false)}>
              Vazgeç
            </button>
          </div>
        </div>
      ) : (
        <div className="dugme-sirasi">
          <button type="button" className="dugme dugme--ana" onClick={onHazirim}>
            Hazırım
          </button>
          <button type="button" className="dugme dugme--sessiz" onClick={() => setSoruyor(true)}>
            Tanıdık arkadaşıma dön
          </button>
        </div>
      )}
    </section>
  );
}
