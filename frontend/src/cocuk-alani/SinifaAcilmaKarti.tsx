import type { SinifaAcilma } from "../types";

/**
 * "Sınıfa açılma" kartı: tanıdık arkadaşlardan sınıfın geri kalanına giden yolun adımları.
 * Sistem açık kurallarla önerir, öğretmen onaylar. Sayılar yalnızca prova ve oturumlardan gelir.
 */
export function SinifaAcilmaKarti({ veri }: { veri: SinifaAcilma }) {
  if (veri.durum === "programda_degil" || veri.durum === "acildi") return null;
  const bekliyor = veri.durum === "onay_bekliyor";
  return (
    <section className={`sinifa-acilma yuzey${bekliyor ? " sinifa-acilma--bekliyor" : ""}`} aria-labelledby="acilma-baslik">
      <div className="sinifa-acilma__ust">
        <h2 id="acilma-baslik">Sınıfa açılma</h2>
        <span className="rozet rozet--lila">Sistem önerir, öğretmen onaylar</span>
      </div>
      {bekliyor ? (
        <p className="sinifa-acilma__mesaj">
          Çok güzel ilerliyorsun. Sınıftaki diğer arkadaşlarınla da çalışmaya <b>hazır olabilirsin</b>.
        </p>
      ) : (
        <p className="sinifa-acilma__mesaj">
          Adımlar tamamlanınca öğretmenine "hazır olabilir" önerisi gider. Acele yok.
        </p>
      )}
      <ul className="ilerleme-listesi">
        {veri.adimlar.map((a) => (
          <li key={a.ad} className={a.tamam ? "ilerleme-listesi__oge--tamam" : undefined}>
            <span className="ilerleme-listesi__ad">{a.ad}</span>
            <span className="ilerleme-listesi__sayi">
              {Math.min(a.deger, a.hedef)} / {a.hedef}
            </span>
            <span
              className="ilerleme-cubugu"
              role="progressbar"
              aria-label={a.ad}
              aria-valuemin={0}
              aria-valuemax={a.hedef}
              aria-valuenow={Math.min(a.deger, a.hedef)}
            >
              <span style={{ width: `${(Math.min(a.deger, a.hedef) / a.hedef) * 100}%` }} />
            </span>
          </li>
        ))}
      </ul>
      {veri.siradaki && <p className="sinifa-acilma__siradaki">{veri.siradaki}</p>}
      {veri.aciklama && (
        <details className="sinifa-acilma__aciklama">
          <summary>Sistem neye bakar?</summary>
          <p>{veri.aciklama}</p>
        </details>
      )}
    </section>
  );
}
