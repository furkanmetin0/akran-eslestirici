import { useCallback, useState } from "react";
import { api } from "../api";
import { Isiltilar } from "../components/Illustrations";
import { TercihlerAdimi } from "../birlikte-oyna/TercihlerAdimi";
import { useKimlik } from "../giris/kimlik";
import { avatarRengi, type Sayfa } from "../sabitler";
import type { TercihProfili } from "../types";
import { usePolling } from "../usePolling";

interface Ayarlar {
  sade: boolean;
  setSade: (x: boolean) => void;
  hareketsiz: boolean;
  setHareketsiz: (x: boolean) => void;
  sesKapali: boolean;
  setSesKapali: (x: boolean) => void;
}

/** Profil: öğrencinin tercihleri, yol haritası, bu cihazın görünüm ayarları ve öğretmen bağlantıları. */
export function ProfilePage({
  git,
  ayarlar,
  onSifirla,
  onCikis,
  baglanti,
}: {
  git: (s: Sayfa) => void;
  ayarlar: Ayarlar;
  /** Yalnızca öğretmende: demoyu baştan al. */
  onSifirla?: () => void;
  onCikis: () => void;
  baglanti: string;
}) {
  const { ogrenciId: BEN } = useKimlik();
  const sorgu = usePolling(useCallback(() => api.ogrenci(BEN), [BEN]), 4000, BEN);
  const [uyari, setUyari] = useState<string | null>(null);
  const ogrenci = sorgu.veri;

  const tercihDegistir = async (t: TercihProfili) => {
    if (!ogrenci) return;
    sorgu.setVeri({ ...ogrenci, tercih_profili: t });
    try {
      await api.tercihKaydet(BEN, t);
      setUyari(null);
    } catch (e) {
      setUyari(e instanceof Error ? e.message : "Tercih kaydedilemedi");
    }
  };

  const anahtar = (ad: string, deger: boolean, degistir: (x: boolean) => void) => (
    <div className="tercih-satiri">
      <span className="tercih-satiri__ad">{ad}</span>
      <button type="button" role="switch" aria-checked={deger} aria-label={ad} className="anahtar" onClick={() => degistir(!deger)}>
        <span className="anahtar__top" />
        <span className="anahtar__yazi">{deger ? "Açık" : "Kapalı"}</span>
      </button>
    </div>
  );

  return (
    <div className="sayfa profil">
      <header className="profil__ust">
        <span className="avatar avatar--buyuk" style={{ background: avatarRengi(BEN) }} aria-hidden="true">
          {ogrenci?.ad.slice(0, 1) ?? "?"}
        </span>
        <div>
          <h1>{ogrenci?.ad ?? "Profil"}</h1>
          <p>
            {ogrenci
              ? `${ogrenci.katilim.tamamlanan_oturum} oturum tamamladın. Tercihlerini istediğin zaman değiştirebilirsin.`
              : "Yükleniyor"}
          </p>
        </div>
      </header>

      {uyari && (
        <p className="panel-uyarisi" role="status">
          {uyari}
        </p>
      )}

      <div className="profil__izgara">
        {ogrenci && <TercihlerAdimi ogrenci={ogrenci} onDegistir={tercihDegistir} onDevam={() => git("oyna")} />}

        <div className="profil__yan">
          <section className="adim-karti" aria-labelledby="cihaz-baslik">
            <h3 id="cihaz-baslik">Bu cihazda görünüm</h3>
            {anahtar("Ses", !ayarlar.sesKapali, (x) => ayarlar.setSesKapali(!x))}
            {anahtar("Hareketi azalt", ayarlar.hareketsiz, ayarlar.setHareketsiz)}
            {anahtar("Görünümü sadeleştir", ayarlar.sade, ayarlar.setSade)}
          </section>

          {onSifirla ? (
            <section className="adim-karti" aria-labelledby="ogretmen-baslik">
              <h3 id="ogretmen-baslik">
                <Isiltilar />
                Öğretmen için
              </h3>
              <div className="dugme-sirasi">
                <button type="button" className="dugme dugme--kucuk" onClick={() => git("ogretmen")}>
                  Öğretmen paneli
                </button>
                <button type="button" className="dugme dugme--kucuk" onClick={() => git("teshis")}>
                  Kısa teşhis
                </button>
                <button type="button" className="dugme dugme--kucuk dugme--sessiz" onClick={onSifirla}>
                  Demoyu baştan al
                </button>
              </div>
              <p className="kucuk-not">Sunucu: {baglanti}</p>
            </section>
          ) : (
            <section className="adim-karti" aria-labelledby="hesap-baslik">
              <h3 id="hesap-baslik">Bu cihaz</h3>
              <p className="kucuk-not">Sunucu: {baglanti}</p>
            </section>
          )}
          <button type="button" className="dugme dugme--sessiz" onClick={onCikis}>
            Çıkış yap
          </button>
        </div>
      </div>
    </div>
  );
}
