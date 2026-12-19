import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import type { KalipDurumu, KalipSonucu } from "../types";

/**
 * İstasyon 3: Sohbet kalıpları. Kısa bir durumda ne denebileceği seçilir. Tek bir "doğru" yok:
 * seçimden sonra işe yarayan seçenekler işaretlenir ve seçilenin nazik açıklaması görünür.
 */
export function SohbetKaliplari({ ogrenciId, onDegisti }: { ogrenciId: string; onDegisti: () => void }) {
  const [durumlar, setDurumlar] = useState<KalipDurumu[] | null>(null);
  const [tur, setTur] = useState<string | null>(null);
  const [no, setNo] = useState(0);
  const [sonuc, setSonuc] = useState<KalipSonucu | null>(null);
  const [hata, setHata] = useState<string | null>(null);

  const acildi = useRef(false);
  useEffect(() => {
    // İstasyonun her açılışı yeni bir tur: o turdaki ilk seçim bir kez sayılır.
    // StrictMode efekti iki kez çalıştırsa da tek tur açılır.
    if (acildi.current) return;
    acildi.current = true;
    Promise.all([api.kaliplar(), api.kalipBaslat(ogrenciId)]).then(
      ([d, t]) => {
        setDurumlar(d);
        setTur(t.tur);
      },
      (e: Error) => setHata(e.message),
    );
  }, [ogrenciId]);

  if (hata) return <p className="panel-uyarisi">{hata}</p>;
  if (!durumlar || !tur) return <p className="adim-karti">Durumlar hazırlanıyor</p>;

  const bitti = no >= durumlar.length;
  const d = durumlar[no];

  const sec = async (i: number) => {
    setHata(null);
    try {
      setSonuc(await api.kalipSec(ogrenciId, tur, d.id, i));
      onDegisti();
    } catch (e) {
      setHata(e instanceof Error ? e.message : "Seçim kaydedilemedi");
    }
  };

  const sonraki = () => {
    setSonuc(null);
    setNo(no + 1);
  };

  if (bitti) {
    return (
      <section className="adim-karti adim-karti--basari" aria-live="polite">
        <h3>Bütün durumları gördün</h3>
        <p>Bu cümleleri arkadaşınla oynarken de kullanabilirsin. Hazır cümleler oyunda da var.</p>
        <button type="button" className="dugme dugme--kucuk" onClick={() => setNo(0)}>
          Baştan bak
        </button>
      </section>
    );
  }

  const iseYarar = new Set(sonuc?.ise_yarayanlar.map((x) => x.no));

  return (
    <section className="adim-karti kaliplar" aria-labelledby="kalip-baslik">
      <p className="sure-bilgisi">
        Durum {no + 1} / {durumlar.length}
      </p>
      <h3 id="kalip-baslik">{d.durum}</h3>
      <p className="kaliplar__soru">{d.soru}</p>

      <div className="kaliplar__secenekler" role="group" aria-label="Seçenekler">
        {d.secenekler.map((s, i) => {
          const secildi = sonuc?.secilen.no === i;
          return (
            <button
              key={s}
              type="button"
              className={`secim kalip-secenegi${sonuc && iseYarar.has(i) ? " kalip-secenegi--ise-yarar" : ""}`}
              aria-pressed={secildi}
              disabled={!!sonuc}
              onClick={() => sec(i)}
            >
              <span>{s}</span>
              {sonuc && iseYarar.has(i) && <span className="kalip-secenegi__isaret">✓ İşe yarar</span>}
            </button>
          );
        })}
      </div>

      {sonuc && (
        <div className="kaliplar__aciklama" aria-live="polite">
          <p>
            <strong>Seçtiğin:</strong> {sonuc.secilen.metin}
          </p>
          <p>{sonuc.secilen.aciklama}</p>
        </div>
      )}

      <div className="dugme-sirasi">
        {sonuc ? (
          <button type="button" className="dugme dugme--ana dugme--kucuk" onClick={sonraki}>
            Sonraki durum
          </button>
        ) : (
          <button type="button" className="dugme dugme--sessiz dugme--kucuk" onClick={sonraki}>
            Bu durumu geç
          </button>
        )}
      </div>
    </section>
  );
}
