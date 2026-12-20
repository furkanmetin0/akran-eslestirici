import { useCallback, useState } from "react";
import { api } from "../../api";
import type { AdimDurumu, AkisAdimId } from "../../types";
import { usePolling } from "../../usePolling";
import { IsinmaCanli } from "./IsinmaCanli";
import { KopruCanli } from "./KopruCanli";
import { OgretmenKarariCanli } from "./OgretmenKarariCanli";
import { TercihlerCanli } from "./TercihlerCanli";
import { UzmanCanli } from "./UzmanCanli";

const DURUM: Record<AdimDurumu, { yazi: string; sinif: string }> = {
  tamam: { yazi: "Tamamlandı", sinif: "tamam" },
  aktif: { yazi: "Şu an bu adımdasınız", sinif: "aktif" },
  sirada: { yazi: "Sırada", sinif: "sirada" },
  atlandi: { yazi: "Bu öğrenci için gerekmiyor", sinif: "atlandi" },
};

/**
 * Bir adımın rehber paneli: amaç, kim ne yapar, kurallar, öğretmene not ve canlı veri.
 * İçerik backend'den gelir (/api/play/steps/{adim}); 2 saniyede bir yenilenir.
 */
export function AdimRehberi({
  adim,
  ogrenci,
  onKapat,
  onAtla,
}: {
  adim: AkisAdimId;
  ogrenci: string;
  onKapat: () => void;
  /** Yalnızca öğretmende: sunum kısayolu. Öğrencide düğme ve öğretmen notu görünmez. */
  onAtla?: (adim: AkisAdimId) => Promise<void>;
}) {
  const sorgu = usePolling(useCallback(() => api.rehber(adim, ogrenci), [adim, ogrenci]), 2000, adim);
  const [atlaniyor, setAtlaniyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const r = sorgu.veri;

  const atla = async () => {
    if (!onAtla) return;
    setAtlaniyor(true);
    setHata(null);
    try {
      await onAtla(adim);
      await sorgu.yenile();
    } catch (e) {
      setHata(e instanceof Error ? e.message : "Adıma geçilemedi");
    } finally {
      setAtlaniyor(false);
    }
  };

  if (!r || r.id !== adim) {
    return (
      <section id="adim-rehberi" className="adim-rehberi" aria-busy="true">
        <p>{sorgu.hata ? `Rehber alınamadı: ${sorgu.hata}` : "Rehber yükleniyor"}</p>
      </section>
    );
  }

  const durum = DURUM[r.durum];

  return (
    <section id="adim-rehberi" className="adim-rehberi" role="tabpanel" aria-labelledby={`adim-sekme-${adim}`}>
      <header className="adim-rehberi__ust">
        <span className="adim-rehberi__no" aria-hidden="true">
          {r.no}
        </span>
        <div className="adim-rehberi__baslik">
          <h2>{r.ad}</h2>
          <p>
            <span className={`durum-rozeti durum-rozeti--${durum.sinif}`}>{durum.yazi}</span>
            <span className="adim-rehberi__sure">{r.sure}</span>
          </p>
        </div>
        <button type="button" className="yuvarlak-dugme" aria-label="Rehberi kapat" onClick={onKapat}>
          ✕
        </button>
      </header>

      <p className="adim-rehberi__amac">{r.amac}</p>

      <div className="adim-rehberi__izgara">
        <div>
          <h3>Kim ne yapar?</h3>
          <ul className="rol-listesi">
            {r.roller.map((x) => (
              <li key={x.kim}>
                <strong>{x.kim}</strong>
                <span>{x.ne}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Kurallar</h3>
          <ul className="kural-listesi">
            {r.kurallar.map((k) => (
              <li key={k}>{k}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="adim-rehberi__canli">
        <h3>Şu an</h3>
        <p className="adim-rehberi__durum-metni">{r.durum_aciklamasi}</p>
        {r.id === "tercihler" && <TercihlerCanli veri={r.canli} />}
        {r.id === "isinma" && <IsinmaCanli veri={r.canli} />}
        {r.id === "ogretmen_karari" && <OgretmenKarariCanli veri={r.canli} />}
        {r.id === "uzman_istasyonu" && <UzmanCanli veri={r.canli} />}
        {r.id === "sinif_koprusu" && <KopruCanli veri={r.canli} />}
      </div>

      {onAtla && (
        <p className="adim-rehberi__not">
          <strong>Öğretmene not:</strong> {r.ogretmene_not}
        </p>
      )}

      {onAtla && (
      <div className="adim-rehberi__alt">
        <button type="button" className="dugme dugme--kucuk" disabled={atlaniyor} onClick={atla}>
          {atlaniyor
            ? "Hazırlanıyor"
            : r.durum === "aktif"
              ? "Bu adımı baştan kur (demo)"
              : r.durum === "tamam"
                ? "Bu adıma geri dön (demo)"
                : "Bu adıma atla (demo)"}
        </button>
        <span className="kucuk-not">
          Sunum kısayolu: demo baştan kurulur, önceki adımlar gerçek hamlelerle otomatik tamamlanır.
        </span>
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
