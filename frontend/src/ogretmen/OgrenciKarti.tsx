import { useCallback } from "react";
import { api } from "../api";
import { skorYaz } from "../components/Visuals";
import { avatarRengi } from "../sabitler";
import type { OgrenciKarti as Kart } from "../types";
import { usePolling } from "../usePolling";
import { HazirlikOzeti } from "./HazirlikOzeti";
import { IkiliGecmisi } from "./IkiliGecmisi";
import { KademeliYonetimi } from "./KademeliYonetimi";

/**
 * Öğrenci kartı: öğretmen panelinde öğrencinin adına tıklayınca açılır.
 * Bölümler: skorlar, katılım, hazırlık köşesi, kademeli köprü (yönetim), ikili geçmişi.
 * Yalnızca gözlemlenebilir eğitim verisi; tanı, duygu ya da kişilik etiketi yok.
 */
export function OgrenciKarti({
  ogrenciId,
  onKapat,
  onDegisti,
}: {
  ogrenciId: string;
  onKapat: () => void;
  onDegisti: () => void;
}) {
  const sorgu = usePolling(useCallback(() => api.ogrenciKarti(ogrenciId), [ogrenciId]), 3000, ogrenciId);
  const k = sorgu.veri;

  const guncellendi = (yeni: Kart) => {
    sorgu.setVeri(yeni);
    onDegisti();
  };

  if (!k || k.id !== ogrenciId) {
    return (
      <section className="ogrenci-karti yuzey" aria-busy="true">
        <p>{sorgu.hata ? `Kart yüklenemedi: ${sorgu.hata}` : "Öğrenci kartı yükleniyor"}</p>
      </section>
    );
  }

  return (
    <section className="ogrenci-karti yuzey" aria-labelledby="ogrenci-karti-baslik">
      <header className="ogrenci-karti__ust">
        <span className="avatar avatar--buyuk" style={{ background: avatarRengi(k.id) }} aria-hidden="true">
          {k.ad.slice(0, 1)}
        </span>
        <div className="ogrenci-karti__kimlik">
          <h2 id="ogrenci-karti-baslik">{k.ad}</h2>
          <p>
            {k.kademeli.aktif ? `Kademeli program: evet, Aşama ${k.kademeli.asama} (${k.kademeli.asama_adi})` : "Olağan sınıf akışı"}
            {". "}
            {k.tercih.sade_mod ? "Sade görünüm" : "Renkli görünüm"}, {k.tercih.iletisim.toLowerCase()},{" "}
            {k.tercih.ilgi_alani.toLowerCase()}
          </p>
        </div>
        <button type="button" className="yuvarlak-dugme" aria-label="Öğrenci kartını kapat" onClick={onKapat}>
          ✕
        </button>
      </header>

      {k.oneriler.length > 0 && (
        <p className="ogrenci-karti__oneri">
          Bu öğrenci için {k.oneriler.length} öneri bekliyor: {k.oneriler.map((o) => o.metin).join(" ")}
        </p>
      )}

      <div className="ogrenci-karti__izgara">
        <div className="kart-bolumu">
          <h3>Adım skorları</h3>
          <ul className="skor-cubuklari">
            {k.skorlar.map((s) => (
              <li key={s.adim}>
                <span className="skor-cubuklari__ad">
                  {s.adim} {s.ad}
                </span>
                <span className="skor-cubuklari__cubuk">
                  <span className={`skor-cubuklari__dolu skor-cubuklari__dolu--${s.durum}`} style={{ width: `${s.skor * 100}%` }} />
                  <span className="skor-cubuklari__esik skor-cubuklari__esik--acik" aria-hidden="true" />
                  <span className="skor-cubuklari__esik skor-cubuklari__esik--guclu" aria-hidden="true" />
                </span>
                <span className="skor-cubuklari__sayi">
                  {skorYaz(s.skor)}
                  {s.degisim && (
                    <span className="skor-cubuklari__degisim"> (önce {skorYaz(s.degisim.eski)})</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
          <p className="kucuk-not">
            Anlatabildiği: {k.gucluler.join(", ") || "henüz yok"}. Desteğe ihtiyaç duyduğu: {k.aciklar.join(", ") || "yok"}.
          </p>
        </div>

        <div className="kart-bolumu">
          <h3>Katılım</h3>
          <dl className="sayi-izgarasi">
            <div>
              <dt>Tamamlanan oturum</dt>
              <dd>{k.katilim.tamamlanan_oturum}</dd>
            </div>
            <div>
              <dt>Anlatıcı olduğu</dt>
              <dd>{k.katilim.anlatici_oldugu}</dd>
            </div>
            <div>
              <dt>Mola (toplam)</dt>
              <dd>{k.katilim.mola}</dd>
            </div>
            <div>
              <dt>Erken ayrılma</dt>
              <dd>{k.katilim.erken_ayrilma}</dd>
            </div>
          </dl>
          <p className="kucuk-not">
            Son 3 oturumda {k.katilim.son_oturumlarda_mola} mola, {k.katilim.son_oturumlarda_erken_ayrilma} erken ayrılma.
            {k.katilim.bu_asamada &&
              ` Bu aşamada ${k.katilim.bu_asamada.oturum} oturum, ${k.katilim.bu_asamada.mola} mola.`}
            Öğrenci {k.katilim.hazirim ? '"hazırım" dedi.' : 'henüz "hazırım" demedi.'}
          </p>
        </div>

        <HazirlikOzeti h={k.hazirlik} />
      </div>

      <KademeliYonetimi kart={k} onGuncellendi={guncellendi} />
      <IkiliGecmisi kart={k} />
    </section>
  );
}
