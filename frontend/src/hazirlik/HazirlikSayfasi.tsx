import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api";
import { useKimlik } from "../giris/kimlik";
import type { HazirlikIstasyonId } from "../types";
import { usePolling } from "../usePolling";
import { AnlatmaProvasi } from "./AnlatmaProvasi";
import { IstasyonKarti } from "./IstasyonKarti";
import { ProvaAciklamasi } from "./ProvaArkadasiRozeti";
import { ProvaIsinmasi } from "./ProvaIsinmasi";
import { SohbetKaliplari } from "./SohbetKaliplari";
import { UygulamaTuru } from "./UygulamaTuru";

/**
 * Hazırlık köşesi: akranla eşleşmeden önce baskısız alıştırma. Herkese açıktır; kademeli
 * programdaki öğrenciye önerilir ama kimse "farklı" gösterilmez. Her istasyon atlanabilir,
 * "Bugünlük bu kadar" her an mümkündür. Puan, sıralama ya da süre baskısı yoktur.
 */
export function HazirlikSayfasi() {
  const { ogrenciId: BEN } = useKimlik();
  const sorgu = usePolling(useCallback(() => api.hazirlik(BEN), []), 10000, BEN);
  const ozet = sorgu.veri;
  const [acik, setAcik] = useState<HazirlikIstasyonId | null>(null);
  const [bittiMesaji, setBittiMesaji] = useState(false);
  const baslikRef = useRef<HTMLHeadingElement>(null);

  // İstasyon açılıp kapanınca odak sayfa başlığına gelir: klavyeyle kaybolmaz.
  useEffect(() => {
    baslikRef.current?.focus();
  }, [acik]);

  // Esc istasyondan çıkarıp listeye döner.
  useEffect(() => {
    if (!acik) return;
    const tus = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAcik(null);
    };
    document.addEventListener("keydown", tus);
    return () => document.removeEventListener("keydown", tus);
  }, [acik]);

  if (!ozet) {
    return <p className="bilgi-karti">{sorgu.hata ? `Hazırlık köşesi açılamadı: ${sorgu.hata}` : "Hazırlık köşesi açılıyor"}</p>;
  }

  const istasyon = ozet.istasyonlar.find((i) => i.id === acik);
  const bugunlukBitir = () => {
    setAcik(null);
    setBittiMesaji(true);
  };

  return (
    <div className="hazirlik-sayfasi">
      <header className="hazirlik-sayfasi__baslik">
        <h1 ref={baslikRef} tabIndex={-1}>
          {istasyon ? istasyon.ad : "Hazırlık köşem"}
        </h1>
        <ProvaAciklamasi metin={ozet.prova_aciklamasi} />
      </header>

      {!istasyon ? (
        <>
          {bittiMesaji && (
            <p className="panel-uyarisi panel-uyarisi--olumlu" role="status">
              Bugünlük bu kadar. İstediğin zaman geri gelebilirsin.
            </p>
          )}
          <p className="hazirlik-sayfasi__giris">
            {ozet.oneriliyor
              ? "Arkadaşınla buluşmadan önce burada deneyebilirsin. Hepsi isteğe bağlı; istediğini seç."
              : "Burada uygulamayı tanıyabilir ve prova edebilirsin. Hepsi isteğe bağlı."}
          </p>

          <ol className="hazirlik-seridi" aria-label="Denediğin istasyonlar">
            {ozet.istasyonlar.map((i, n) => (
              <li key={i.id} className={`hazirlik-seridi__durak${i.durum === "denendi" ? " hazirlik-seridi__durak--denendi" : ""}`}>
                <span className="hazirlik-seridi__no" aria-hidden="true">
                  {i.durum === "denendi" ? "✓" : n + 1}
                </span>
                <span>{i.ad}</span>
                <span className="gorunmez">{i.durum === "denendi" ? "denedin" : "henüz denemedin"}</span>
              </li>
            ))}
          </ol>

          <div className="siradaki-oneri">
            <h2>Sıradaki önerim</h2>
            {ozet.siradaki ? (
              <>
                <p>
                  <strong>{ozet.siradaki.ad}:</strong> {ozet.siradaki.aciklama}
                </p>
                <button type="button" className="dugme dugme--ana dugme--kucuk" onClick={() => setAcik(ozet.siradaki!.id)}>
                  {ozet.siradaki.ad} istasyonunu aç
                </button>
              </>
            ) : (
              <p>Dört istasyonu da denedin. İstediğini yeniden deneyebilir ya da Birlikte Oyna'ya geçebilirsin.</p>
            )}
          </div>

          <ul className="istasyon-kartlari">
            {ozet.istasyonlar.map((i, n) => (
              <IstasyonKarti
                key={i.id}
                istasyon={i}
                no={n + 1}
                onDene={() => {
                  setBittiMesaji(false);
                  setAcik(i.id);
                }}
              />
            ))}
          </ul>
        </>
      ) : (
        <>
          <div className="dugme-sirasi hazirlik-sayfasi__gezinme">
            <button type="button" className="dugme dugme--sessiz dugme--kucuk" onClick={() => setAcik(null)}>
              ← İstasyonlara dön
            </button>
            <button type="button" className="dugme dugme--sessiz dugme--kucuk" onClick={bugunlukBitir}>
              Bugünlük bu kadar
            </button>
          </div>
          {acik === "tur" && <UygulamaTuru ogrenciId={BEN} onBitti={sorgu.yenile} />}
          {acik === "isinma" && <ProvaIsinmasi ogrenciId={BEN} onDegisti={sorgu.yenile} />}
          {acik === "kaliplar" && <SohbetKaliplari ogrenciId={BEN} onDegisti={sorgu.yenile} />}
          {acik === "anlatma" && <AnlatmaProvasi ogrenciId={BEN} adimlar={ozet.anlatma_adimlari} onDegisti={sorgu.yenile} />}
        </>
      )}
    </div>
  );
}
