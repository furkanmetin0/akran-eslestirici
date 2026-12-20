import { useState } from "react";

const ASAMALAR = [
  { ad: "Keşif", alt: "Akışı tanı, prova arkadaşıyla dene" },
  { ad: "Isınma", alt: "Tanıdık arkadaşınla Yarım harita" },
  { ad: "Ders köprüsü", alt: "Güçlü adımında anlat ya da dinle" },
  { ad: "Sınıfa katılım", alt: "Sınıftaki arkadaşlarınla öğren" },
];

const DONUS = ["Aşama 0'a", "Aşama 1'e", "Aşama 2'ye"];

/**
 * Kademeli programdaki öğrencinin yol haritası: dört aşama, hangisinde olduğu, sonrakileri kimin açtığı.
 * Önceki aşamaya dönmek her zaman serbesttir; yanlış tıklamaya karşı bir kez daha sorulur.
 */
export function YolHaritasi({ asama, onGeri }: { asama: number; onGeri: () => Promise<void> }) {
  const [soruyor, setSoruyor] = useState(false);
  const [bekliyor, setBekliyor] = useState(false);

  const don = async () => {
    setBekliyor(true);
    try {
      await onGeri();
      setSoruyor(false);
    } finally {
      setBekliyor(false);
    }
  };

  return (
    <section className="asama-yolu yuzey" aria-labelledby="yol-baslik">
      <h2 id="yol-baslik">Yol haritam</h2>
      <ol className="asama-yolu__liste">
        {ASAMALAR.map((a, i) => {
          const durum = i < asama ? "tamam" : i === asama ? "simdi" : "kapali";
          return (
            <li key={a.ad} className={`yol-durak yol-durak--${durum}`} aria-current={durum === "simdi" ? "step" : undefined}>
              <span className="yol-durak__no" aria-hidden="true">
                {durum === "tamam" ? "✓" : i}
              </span>
              <span className="yol-durak__metin">
                <b>
                  Aşama {i} · {a.ad}
                </b>
                <span>{a.alt}</span>
              </span>
              <span className="yol-durak__etiket">
                {durum === "tamam" ? "Tamamlandı" : durum === "simdi" ? "Şimdi buradasın" : "Öğretmen açar"}
              </span>
            </li>
          );
        })}
      </ol>
      {asama > 0 &&
        (soruyor ? (
          <div className="asama-yolu__soru" role="group" aria-label="Önceki aşamaya dönmeyi onayla">
            <p>{DONUS[asama - 1]} dönülsün mü? Açıklama yapman gerekmez.</p>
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
          <button type="button" className="dugme dugme--sessiz dugme--kucuk" onClick={() => setSoruyor(true)}>
            Önceki aşamaya dön
          </button>
        ))}
    </section>
  );
}
