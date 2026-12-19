import { useState } from "react";
import { api } from "../api";
import type { Oturum } from "../types";

/**
 * Teşekkür kartı: uzman istasyonu bitince öğrenciler birbirine hazır bir cümleyle teşekkür eder.
 * İsteğe bağlıdır. Gelen kart da burada görünür.
 */
export function TesekkurKarti({
  oturum,
  ben,
  esAd,
  onGonderildi,
}: {
  oturum: Oturum;
  ben: string;
  esAd: string;
  onGonderildi: () => void;
}) {
  const [hata, setHata] = useState<string | null>(null);
  const gelen = oturum.tesekkurler?.find((t) => t.alan === ben);
  const giden = oturum.tesekkurler?.find((t) => t.gonderen === ben);
  const secenekler = oturum.tesekkur_secenekleri ?? [];

  const gonder = async (id: string) => {
    setHata(null);
    try {
      await api.tesekkur(oturum.id, ben, id);
      onGonderildi();
    } catch (e) {
      setHata(e instanceof Error ? e.message : "Gönderilemedi");
    }
  };

  return (
    <div className="tesekkur">
      {gelen && (
        <p className="tesekkur__gelen" aria-live="polite">
          <span className="tesekkur__ikon" aria-hidden="true">
            💌
          </span>
          <span>
            <strong>{gelen.gonderen_ad} sana teşekkür kartı gönderdi:</strong> {gelen.metin}
          </span>
        </p>
      )}
      {giden ? (
        <p className="kucuk-not">
          {esAd} adlı arkadaşına gönderdin: “{giden.metin}”
        </p>
      ) : (
        <>
          <p className="tesekkur__soru">İstersen {esAd} adlı arkadaşına bir teşekkür kartı gönder:</p>
          <div className="secim-dugmeleri">
            {secenekler.map((s) => (
              <button key={s.id} type="button" className="secim" onClick={() => gonder(s.id)}>
                {s.metin}
              </button>
            ))}
          </div>
        </>
      )}
      {hata && <p className="panel-uyarisi">{hata}</p>}
    </div>
  );
}
