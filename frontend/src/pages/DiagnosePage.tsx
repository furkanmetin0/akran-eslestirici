import { useEffect, useState } from "react";
import { api } from "../api";
import { KesirModeli, skorSinifi, skorYaz } from "../components/Visuals";
import type { Cift, Konu, Ogrenci } from "../types";

/** Kısa teşhis: 4 adım × 2 soru. Canlı katılan bir öğrenci için açık haritası çıkarır. */
export function DiagnosePage({ onTamam }: { onTamam: () => void }) {
  const [konu, setKonu] = useState<Konu | null>(null);
  const [ad, setAd] = useState("");
  const [cevaplar, setCevaplar] = useState<Record<string, number>>({});
  const [sonuc, setSonuc] = useState<Ogrenci | null>(null);
  const [ciftler, setCiftler] = useState<Cift[]>([]);
  const [hata, setHata] = useState<string | null>(null);
  const [adlar, setAdlar] = useState<Record<string, string>>({});

  useEffect(() => {
    api.konu().then(setKonu).catch((e: Error) => setHata(e.message));
  }, []);

  if (!konu) return <p className="bilgi-karti">{hata ?? "Sorular yükleniyor"}</p>;

  const tumu = konu.sorular.length;
  const cevaplanan = Object.keys(cevaplar).length;

  const gonder = async (e: React.FormEvent) => {
    e.preventDefault();
    setHata(null);
    try {
      const o = await api.teshis(cevaplar, ad.trim());
      setSonuc(o);
      const [m, s] = await Promise.all([api.eslestir(o.id), api.sinif()]);
      setCiftler(m.ciftler.slice(0, 2));
      setAdlar(Object.fromEntries(s.ogrenciler.map((x) => [x.id, x.ad])));
      onTamam();
    } catch (err) {
      setHata(err instanceof Error ? err.message : "Gönderilemedi");
    }
  };

  if (sonuc) {
    return (
      <section className="teshis yuzey" aria-labelledby="sonuc-baslik">
        <h2 id="sonuc-baslik">{sonuc.ad}, haritan hazır</h2>
        <ul className="sonuc-listesi">
          {konu.adimlar.map((a) => (
            <li key={a.id}>
              <span>{a.ad}</span>
              <span className={`skor ${skorSinifi(sonuc.skorlar[a.id])}`}>{skorYaz(sonuc.skorlar[a.id])}</span>
            </li>
          ))}
        </ul>
        {ciftler.length > 0 ? (
          <>
            <h3>Seninle iyi çalışabilecek arkadaşlar</h3>
            <ul className="eslesme-listesi">
              {ciftler.map((c) => (
                <li key={`${c.ogrenci_a}-${c.ogrenci_b}`}>
                  <p className="eslesme-listesi__ikili">
                    {adlar[c.ogrenci_a]} ve {adlar[c.ogrenci_b]}
                  </p>
                  <p className="eslesme-listesi__neden">{c.neden}</p>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="bos-durum">Şu an tamamlayıcı bir eşleşme bulunamadı; öğretmenin seninle birlikte planlayacak.</p>
        )}
        <button
          type="button"
          className="dugme dugme--sessiz"
          onClick={() => {
            setSonuc(null);
            setCevaplar({});
            setAd("");
          }}
        >
          Başka bir öğrenci için başla
        </button>
      </section>
    );
  }

  return (
    <form className="teshis yuzey" onSubmit={gonder} aria-labelledby="teshis-baslik">
      <h2 id="teshis-baslik">{konu.ad}: kısa teşhis</h2>
      <p className="aciklama-metni">
        {tumu} kısa soru. Yanlış cevap sorun değil; amaç hangi adımda kimin kime yardım edebileceğini bulmak.
      </p>
      <label className="ad-alani">
        Adın
        <input value={ad} onChange={(e) => setAd(e.target.value)} required maxLength={30} autoComplete="off" />
      </label>

      {konu.adimlar.map((a) => (
        <fieldset key={a.id} className="soru-grubu">
          <legend>
            {a.id}. {a.ad}
          </legend>
          {konu.sorular
            .filter((q) => q.adim === a.id)
            .map((q) => (
              <div key={q.id} className="soru">
                <p>{q.soru}</p>
                {q.model && <KesirModeli {...q.model} />}
                <div className="secim-dugmeleri" role="radiogroup" aria-label={q.soru}>
                  {q.secenekler.map((s, i) => (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={cevaplar[q.id] === i}
                      className="secim"
                      onClick={() => setCevaplar({ ...cevaplar, [q.id]: i })}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ))}
        </fieldset>
      ))}

      {hata && (
        <p className="panel-uyarisi" role="alert">
          {hata}
        </p>
      )}
      <button type="submit" className="dugme dugme--ana" disabled={!ad.trim() || cevaplanan < tumu}>
        Haritamı çıkar ({cevaplanan}/{tumu})
      </button>
    </form>
  );
}
