import { skorSinifi, skorYaz } from "../../components/Visuals";
import type { UzmanCanli as Veri } from "../../types";

/** Adım 4 canlı verisi: kim kime hangi adımı anlatıyor, neden, oturum nerede. */
export function UzmanCanli({ veri }: { veri: Veri }) {
  const { odak, oturum } = veri;
  if (!odak) return <p>Bu ikili için uzman istasyonu adımı yok.</p>;

  return (
    <div className="canli-izgara">
      <div className="canli-kart">
        <h4>Bu istasyonun konusu: {odak.adim_adi}</h4>
        <div className="anlatim-yonu">
          <div>
            <strong>{odak.anlatan}</strong>
            <span>anlatır</span>
            <span className={`skor ${skorSinifi(odak.anlatan_skor)}`}>{skorYaz(odak.anlatan_skor)}</span>
          </div>
          <span className="anlatim-yonu__ok" aria-hidden="true">
            →
          </span>
          <div>
            <strong>{odak.ogrenen}</strong>
            <span>öğrenir</span>
            <span className={`skor ${skorSinifi(odak.ogrenen_skor)}`}>{skorYaz(odak.ogrenen_skor)}</span>
          </div>
        </div>
        <p className="kucuk-not">
          {odak.iki_yonlu
            ? "İki yönlü eşleşme: bir sonraki istasyonda roller değişebilir, öteki de anlatıcı olur."
            : "Tek yönlü eşleşme."}
        </p>
      </div>
      <div className="canli-kart">
        <h4>Oturumun ilerleyişi</h4>
        {oturum ? (
          <>
            <ul className="kosul-listesi">
              {oturum.asamalar.map((a) => (
                <li key={a.ad} className={a.tamam ? "kosul kosul--tamam" : "kosul"}>
                  <span className="kosul__isaret" aria-hidden="true">
                    {a.tamam ? "✓" : "•"}
                  </span>
                  <span className="kosul__ad">{a.ad}</span>
                </li>
              ))}
            </ul>
            <p className="kucuk-not">
              Kart: {oturum.kart_kaynagi === "llm" ? "yapay zekâ hazırladı" : "hazır kart"}
              {oturum.skor_degisimi &&
                `. ${odak.ogrenen} için ${odak.adim_adi}: ${skorYaz(oturum.skor_degisimi.eski)} → ${skorYaz(oturum.skor_degisimi.yeni)}`}
            </p>
          </>
        ) : (
          <p>İstasyon henüz açılmadı. Öğretmen aşama geçişini onaylayınca sıradaki oturum uzman istasyonu olur.</p>
        )}
      </div>
    </div>
  );
}
