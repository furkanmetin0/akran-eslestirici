import { useEffect, useState } from "react";
import { api } from "../api";
import type { TurAdimi } from "../types";

type Hedef = TurAdimi["hedef"];

/**
 * İstasyon 1: Uygulamayı tanı. Oturum ekranının görsel bir kopyası; düğmeler sonuçsuzdur.
 * Her adımda tek bir düğme vurgulanır; öğrenci ona basınca sonraki adıma geçilir.
 */
export function UygulamaTuru({ ogrenciId, onBitti }: { ogrenciId: string; onBitti: () => void }) {
  const [adimlar, setAdimlar] = useState<TurAdimi[] | null>(null);
  const [no, setNo] = useState(0);
  const [bitti, setBitti] = useState(false);
  const [hata, setHata] = useState<string | null>(null);

  useEffect(() => {
    api.hazirlikTuru().then(setAdimlar, (e: Error) => setHata(e.message));
  }, []);

  if (hata) return <p className="panel-uyarisi">Tur yüklenemedi: {hata}</p>;
  if (!adimlar) return <p className="adim-karti">Tur hazırlanıyor</p>;

  const adim = adimlar[no];
  const hedef: Hedef | null = bitti ? null : adim.hedef;
  // Mola kartı, "Mola ver"e basıldıktan sonra (devam ve bitir adımlarında) açık görünür.
  const moladaGorunur = !bitti && (hedef === "devam" || hedef === "bitir");

  const bas = async (h: Hedef) => {
    if (h !== hedef) return;
    if (no < adimlar.length - 1) {
      setNo(no + 1);
      return;
    }
    setBitti(true);
    try {
      await api.hazirlikTurTamam(ogrenciId);
    } finally {
      onBitti();
    }
  };

  const vurgu = (h: Hedef) => (h === hedef ? " tur-hedef" : "");
  const etiket = (h: Hedef) => (h === hedef ? { "aria-describedby": "tur-yonerge" } : {});

  return (
    <section className="adim-karti uygulama-turu" aria-labelledby="tur-baslik">
      <h3 id="tur-baslik">Uygulamayı tanı</h3>

      <div className="tur-yonergesi" id="tur-yonerge" aria-live="polite">
        {bitti ? (
          <>
            <h4>Turu bitirdin</h4>
            <p>Artık düğmeleri tanıyorsun. Arkadaşınla oynarken ekran tam böyle görünecek.</p>
          </>
        ) : (
          <>
            <p className="sure-bilgisi">
              Adım {no + 1} / {adimlar.length}
            </p>
            <h4>{adim.baslik}</h4>
            <p>{adim.metin}</p>
            {hedef === "ileri" && (
              <button type="button" className="dugme dugme--ana dugme--kucuk tur-hedef" onClick={() => bas("ileri")}>
                Başlayalım
              </button>
            )}
          </>
        )}
      </div>

      <div className="deneme-ekrani" aria-label="Deneme ekranı (sonuçsuz)">
        <p className="deneme-ekrani__etiket">Deneme modu: burada bastıkların hiçbir şeyi değiştirmez</p>
        <div className="deneme-ekrani__ust">
          <button type="button" className={`sira-gostergesi sira-gostergesi--bende${vurgu("sira")}`} {...etiket("sira")} onClick={() => bas("sira")}>
            Sıra sende
          </button>
          {!moladaGorunur && (
            <button type="button" className={`dugme dugme--mola${vurgu("mola")}`} {...etiket("mola")} onClick={() => bas("mola")}>
              Mola ver
            </button>
          )}
        </div>

        {moladaGorunur ? (
          <div className="mola-karti">
            <h4>Mola</h4>
            <p>İstediğin kadar dinlen. Hazır olduğunda "Devam et" düğmesine bas.</p>
            <div className="dugme-sirasi">
              <button type="button" className={`dugme dugme--ana${vurgu("devam")}`} {...etiket("devam")} onClick={() => bas("devam")}>
                Devam et
              </button>
              <button type="button" className={`dugme dugme--sessiz${vurgu("bitir")}`} {...etiket("bitir")} onClick={() => bas("bitir")}>
                Bugünlük bitir
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="hazir-cumleler" aria-label="Hazır cümleler (deneme)">
              {["Benim ipucum şu:", "Senin ipucun ne?"].map((c, i) => (
                <button
                  key={c}
                  type="button"
                  className={`secim${i === 0 ? vurgu("hazir_cumle") : ""}`}
                  {...(i === 0 ? etiket("hazir_cumle") : {})}
                  onClick={() => bas("hazir_cumle")}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="emoji-dugmeleri" role="group" aria-label="Emoji ile cevap ver (deneme)">
              {[
                ["👍", "Anladım"],
                ["✋", "Biraz bekle"],
              ].map(([e, anlam], i) => (
                <button
                  key={e}
                  type="button"
                  className={`emoji-dugmesi${i === 0 ? vurgu("emoji") : ""}`}
                  {...(i === 0 ? etiket("emoji") : {})}
                  onClick={() => bas("emoji")}
                >
                  <span aria-hidden="true">{e}</span>
                  <span className="emoji-dugmesi__anlam">{anlam}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
