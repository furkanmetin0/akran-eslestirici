import { useState } from "react";
import { api } from "../api";
import type { AnlatmaSonucu, HazirlikOzeti } from "../types";

const EN_AZ = 10;
const EN_COK = 400;

/**
 * İstasyon 4: Anlatma provası. Öğrenci bir adımı birkaç cümleyle yazar; kısa ve olumlu bir
 * geri bildirim ile "Arkadaşın bunu sorabilir" sorusu gelir. Not ya da doğruluk yargısı yok.
 * Yazılan metin yalnızca bu istekte gider ve saklanmaz. Soruya yazılan cevap hiç gönderilmez.
 */
export function AnlatmaProvasi({
  ogrenciId,
  adimlar,
  onDegisti,
}: {
  ogrenciId: string;
  adimlar: HazirlikOzeti["anlatma_adimlari"];
  onDegisti: () => void;
}) {
  const [adim, setAdim] = useState(adimlar[0]?.id ?? "M1");
  const [metin, setMetin] = useState("");
  const [sonuc, setSonuc] = useState<AnlatmaSonucu | null>(null);
  const [cevap, setCevap] = useState("");
  const [kapandi, setKapandi] = useState(false);
  const [bekliyor, setBekliyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);

  const gonder = async () => {
    setBekliyor(true);
    setHata(null);
    try {
      const s = await api.anlat(ogrenciId, adim, metin);
      setSonuc(s);
      if (s.tamam) onDegisti();
    } catch (e) {
      setHata(e instanceof Error ? e.message : "Geri bildirim alınamadı");
    } finally {
      setBekliyor(false);
    }
  };

  const yeniden = () => {
    setMetin("");
    setSonuc(null);
    setCevap("");
    setKapandi(false);
  };

  const geri = sonuc?.tamam ? sonuc : null;

  return (
    <section className="adim-karti anlatma" aria-labelledby="anlatma-baslik">
      <h3 id="anlatma-baslik">Anlatma provası</h3>
      <p>Bir adımı arkadaşına anlatır gibi 1-3 cümleyle yaz. Not verilmez; yalnızca kısa bir geri bildirim gelir.</p>

      {!geri && (
        <>
          <fieldset className="anlatma__adimlar">
            <legend>Hangi adımı anlatmak istersin?</legend>
            <div className="secim-dugmeleri">
              {adimlar.map((a) => (
                <button key={a.id} type="button" className="secim" aria-pressed={adim === a.id} onClick={() => setAdim(a.id)}>
                  {a.ad}
                  {a.guclu && <span className="anlatma__guclu"> · bu adımda güçlüsün</span>}
                </button>
              ))}
            </div>
          </fieldset>

          <label className="anlatma__alan">
            Anlatımın
            <textarea
              value={metin}
              rows={4}
              maxLength={EN_COK}
              placeholder="Örneğin: Paydalar aynıysa payı büyük olan kesir daha büyüktür."
              onChange={(e) => setMetin(e.target.value)}
            />
          </label>
          <p className="kucuk-not">
            {metin.length} / {EN_COK} karakter. Yazdıkların saklanmaz; yalnızca bu geri bildirim için kullanılır.
          </p>
          {sonuc && !sonuc.tamam && (
            <p className="nazik-not" role="status">
              {sonuc.mesaj}
            </p>
          )}
          <button
            type="button"
            className="dugme dugme--ana dugme--kucuk"
            disabled={bekliyor || metin.trim().length === 0}
            onClick={gonder}
          >
            {bekliyor ? "Geri bildirim hazırlanıyor" : "Geri bildirim al"}
          </button>
          {metin.trim().length > 0 && metin.trim().length < EN_AZ && (
            <p className="kucuk-not">Biraz daha yazarsan geri bildirim daha yararlı olur.</p>
          )}
        </>
      )}

      {geri && (
        <div className="anlatma__sonuc" aria-live="polite">
          <p className="anlatma__kaynak">{geri.kaynak === "llm" ? "Yapay zekâ" : "Hazır geri bildirim"}</p>
          <p className="anlatma__geri">{geri.geri_bildirim}</p>
          {geri.ipucu && <p className="kucuk-not">{geri.ipucu}</p>}
          <div className="anlatma__soru">
            <h4>Arkadaşın bunu sorabilir</h4>
            <p>{geri.arkadasin_sorusu}</p>
          </div>
          {!kapandi ? (
            <>
              <label className="anlatma__alan">
                İstersen cevabını yaz (gönderilmez)
                <textarea value={cevap} rows={3} maxLength={EN_COK} onChange={(e) => setCevap(e.target.value)} />
              </label>
              <div className="dugme-sirasi">
                <button type="button" className="dugme dugme--kucuk" onClick={() => setKapandi(true)}>
                  {cevap.trim() ? "Cevabımı yazdım" : "Cevap yazmadan devam et"}
                </button>
              </div>
            </>
          ) : (
            <p className="panel-uyarisi panel-uyarisi--olumlu">
              {cevap.trim() ? geri.kapanis : "Tamam. Arkadaşın sorarsa birlikte düşünebilirsiniz."}
            </p>
          )}
          <button type="button" className="dugme dugme--sessiz dugme--kucuk" onClick={yeniden}>
            Yeni bir anlatım yaz
          </button>
        </div>
      )}

      {hata && (
        <p className="panel-uyarisi" role="status">
          {hata}
        </p>
      )}
    </section>
  );
}
