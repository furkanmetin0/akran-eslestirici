import { useCallback, useState } from "react";
import { api } from "../api";
import { YeniArkadasSecimi } from "../ogretmen/YeniArkadasSecimi";
import { usePolling } from "../usePolling";

/**
 * Adım 3: Öğretmen kararı.
 * Demo modunda öğretmenin onay kartı öğrenci ekranlarının yanında görünür.
 * Sınıfta bu kart yalnızca öğretmen panelindedir; öğrenci yalnızca sonucu görür.
 */
export function OgretmenKarari({ ogrenciId, onDegisti }: { ogrenciId: string; onDegisti: () => void }) {
  const sorgu = usePolling(useCallback(() => api.kararOzeti(ogrenciId), [ogrenciId]), 2000, ogrenciId);
  const [gerekce, setGerekce] = useState("");
  const [bekliyor, setBekliyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const [secim, setSecim] = useState<string | null | undefined>(undefined);
  const ozet = sorgu.veri;

  if (!ozet || ozet.durum === "gerekmiyor") return null;
  const oneri = ozet.bekleyen[0];
  const son = ozet.son_karar;
  const adaylar = oneri?.yeni_arkadas_adaylari;
  const yeniArkadas = secim === undefined ? (adaylar?.[0]?.id ?? null) : secim;

  const islem = async (fn: () => Promise<unknown>) => {
    setBekliyor(true);
    setHata(null);
    try {
      await fn();
      setGerekce("");
      await sorgu.yenile();
      onDegisti();
    } catch (e) {
      setHata(e instanceof Error ? e.message : "İşlem yapılamadı");
    } finally {
      setBekliyor(false);
    }
  };


  return (
    <section className={`karar-karti karar-karti--${ozet.durum}`} aria-labelledby="karar-baslik">
      <p className="karar-karti__etiket">Öğretmenin ekranından</p>
      <h2 id="karar-baslik">Öğretmen kararı</h2>
      {!oneri && <p>{ozet.mesaj}</p>}

      {oneri && (
        <div className="karar-karti__oneri">
          <p className="karar-karti__metin">{oneri.metin}</p>
          <p className="karar-karti__dayanak">Dayandığı veri: {oneri.dayanak}</p>
          {adaylar && <YeniArkadasSecimi adaylar={adaylar} secili={yeniArkadas} onSec={setSecim} grup={oneri.id} />}
          <label className="karar-karti__gerekce">
            Not (isteğe bağlı)
            <input
              type="text"
              value={gerekce}
              maxLength={140}
              placeholder="Örneğin: Isınma oyunlarında rahattı"
              onChange={(e) => setGerekce(e.target.value)}
            />
          </label>
          <div className="dugme-sirasi">
            <button
              type="button"
              className="dugme dugme--ana"
              disabled={bekliyor}
              onClick={() =>
                islem(() => api.kararVer(oneri.id, "uygula", gerekce, adaylar ? (yeniArkadas ?? undefined) : undefined))
              }
            >
              {adaylar ? "Onayla" : "Uygula"}
            </button>
            <button
              type="button"
              className="dugme dugme--sessiz"
              disabled={bekliyor}
              onClick={() => islem(() => api.kararVer(oneri.id, "yok_say", gerekce))}
            >
              Şimdilik bekle
            </button>
          </div>
        </div>
      )}

      {!oneri && son && (
        <div className="karar-karti__sonuc">
          <p>
            {son.karar === "uygula" && son.etki
              ? `Aşama ${son.etki.eski_asama} → Aşama ${son.etki.yeni_asama}${
                  son.etki.yeni_arkadas_ad ? ` · İlk yeni arkadaş: ${son.etki.yeni_arkadas_ad}` : ""
                }`
              : "Öğrenci bu aşamada devam ediyor."}
            {son.gerekce && <span className="karar-karti__not"> Not: {son.gerekce}</span>}
          </p>
          <button type="button" className="dugme dugme--kucuk dugme--sessiz" disabled={bekliyor} onClick={() => islem(api.kararGeriAl)}>
            Kararı geri al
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
