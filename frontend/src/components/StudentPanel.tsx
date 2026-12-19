import { useCallback, useEffect, useRef, useState } from "react";
import { api, type HamleTuru } from "../api";
import type { Cift, TercihProfili } from "../types";
import { basariSesi, siraSesi } from "../ses";
import { usePolling } from "../usePolling";
import { ExpertStation } from "./ExpertStation";
import { PreferenceCard } from "./PreferenceCard";
import { TodayCard } from "./TodayCard";
import { WarmupGame } from "./WarmupGame";

type Evre = "tercih" | "plan" | "oturum";

/** Tek bir öğrencinin ekranı. Demo modunda iki tanesi yan yana durur. */
export function StudentPanel({
  ogrenciId,
  cift,
  oturumId,
  tur,
  adlar,
  adimAdlari,
  onBasla,
}: {
  ogrenciId: string;
  cift: Cift | null;
  oturumId: string | null;
  tur: number;
  adlar: Record<string, string>;
  adimAdlari: Record<string, string>;
  onBasla: () => Promise<void>;
}) {
  const [evre, setEvre] = useState<Evre>("tercih");
  const [bekliyor, setBekliyor] = useState(false);
  const [uyari, setUyari] = useState<string | null>(null);

  // Yeni tur başlayınca (ör. öğretmen aşama geçişini onayladı) ekran tercihlere döner.
  useEffect(() => setEvre("tercih"), [tur]);

  const ogrenciSorgu = usePolling(useCallback(() => api.ogrenci(ogrenciId), [ogrenciId]), 2000, ogrenciId);
  const ogrenci = ogrenciSorgu.veri;

  const oturumSorgu = usePolling(
    oturumId ? () => api.oturum(oturumId, ogrenciId) : null,
    1000,
    oturumId ?? "",
  );
  const oturum = oturumSorgu.veri;

  // Sesler: oturum bitince bir kez başarı sesi, sıra bu öğrenciye geçince kısa bir ton.
  const onceki = useRef<{ bitti: boolean; sira: string } | null>(null);
  useEffect(() => {
    if (!oturum) {
      onceki.current = null;
      return;
    }
    const o = onceki.current;
    if (o && !o.bitti && oturum.bitti) basariSesi();
    else if (o && !oturum.bitti && o.sira !== ogrenciId && oturum.sira === ogrenciId) siraSesi();
    onceki.current = { bitti: oturum.bitti, sira: oturum.sira };
  }, [oturum, ogrenciId]);

  useEffect(() => {
    if (!uyari) return;
    const z = window.setTimeout(() => setUyari(null), 3500);
    return () => window.clearTimeout(z);
  }, [uyari]);

  if (!ogrenci) {
    return (
      <article className="ogrenci-paneli ogrenci-paneli--yukleniyor" aria-busy="true">
        <p>{ogrenciSorgu.hata ? `Öğrenci yüklenemedi: ${ogrenciSorgu.hata}` : "Yükleniyor"}</p>
      </article>
    );
  }

  const sade = ogrenci.tercih_profili.sade_mod;
  const es = cift ? (cift.ogrenci_a === ogrenciId ? cift.ogrenci_b : cift.ogrenci_a) : null;

  const tercihDegistir = async (t: TercihProfili) => {
    ogrenciSorgu.setVeri({ ...ogrenci, tercih_profili: t });
    try {
      await api.tercihKaydet(ogrenciId, t);
    } catch (e) {
      setUyari(e instanceof Error ? e.message : "Tercih kaydedilemedi");
    }
  };

  const hamle = async (tipi: HamleTuru, deger?: string | number) => {
    if (!oturumId) return;
    try {
      await api.hamle(oturumId, ogrenciId, tipi, deger);
      await oturumSorgu.yenile();
    } catch (e) {
      setUyari(e instanceof Error ? e.message : "Hamle gönderilemedi");
    }
  };

  const basla = async () => {
    setBekliyor(true);
    try {
      await onBasla();
      setEvre("oturum");
    } catch (e) {
      setUyari(e instanceof Error ? e.message : "Oturum başlatılamadı");
    } finally {
      setBekliyor(false);
    }
  };

  const molada = oturum?.mola === ogrenciId;
  const esMolada = oturum?.mola && oturum.mola !== ogrenciId;
  const asama = ogrenci.kademeli_program.aktif ? ogrenci.kademeli_program.asama : null;

  return (
    <article className={`ogrenci-paneli${sade ? " ogrenci-paneli--sade" : ""}`} aria-label={`${ogrenci.ad} ekranı`}>
      <header className="ogrenci-paneli__baslik">
        <span className="avatar" aria-hidden="true">
          {ogrenci.ad.slice(0, 1)}
        </span>
        <div>
          <h2>{ogrenci.ad}</h2>
          <p className="ogrenci-paneli__alt">
            {asama !== null ? `Kademeli köprü, aşama ${asama}` : "Sınıf oturumu"}
          </p>
        </div>
        {evre === "oturum" && oturum && !oturum.bitti && (
          <button type="button" className="dugme dugme--mola" onClick={() => hamle(molada ? "devam" : "mola")}>
            {molada ? "Devam et" : "Mola ver"}
          </button>
        )}
      </header>

      {uyari && (
        <p className="panel-uyarisi" role="status">
          {uyari}
        </p>
      )}

      {evre === "tercih" && <PreferenceCard ogrenci={ogrenci} onDegistir={tercihDegistir} onDevam={() => setEvre("plan")} />}

      {evre === "plan" &&
        (cift && es ? (
          <>
            {oturumId && <p className="hazir-notu">{adlar[es]} hazır, seni bekliyor.</p>}
            <TodayCard
              ben={ogrenciId}
              cift={cift}
              adlar={adlar}
              adimAdlari={adimAdlari}
              iletisimYazili={ogrenci.tercih_profili.iletisim === "yazili"}
              onBasla={basla}
              onGeri={() => setEvre("tercih")}
              bekliyor={bekliyor}
            />
          </>
        ) : (
          <section className="adim-karti">
            <h3>Bugün ne olacak?</h3>
            <p>Şu an senin için uygun bir eşleşme yok. Öğretmenin seninle birlikte bir etkinlik planlayacak.</p>
            <button type="button" className="dugme dugme--sessiz" onClick={() => setEvre("tercih")}>
              Tercihlerime dön
            </button>
          </section>
        ))}

      {evre === "oturum" && !oturum && <p className="adim-karti">Oturum hazırlanıyor</p>}

      {evre === "oturum" && oturum && molada && (
        <section className="mola-karti" aria-live="polite">
          <h3>Mola</h3>
          <p>İstediğin kadar dinlen. Hazır olduğunda "Devam et" düğmesine bas; kaldığın yerden devam edersiniz.</p>
        </section>
      )}

      {evre === "oturum" && oturum && esMolada && (
        <p className="es-mola-notu" role="status">
          Arkadaşın kısa bir mola verdi. Hazır olunca devam edeceksiniz.
        </p>
      )}

      {evre === "oturum" && oturum && !molada && oturum.tip === "isinma" && (
        <WarmupGame oturum={oturum} ben={ogrenciId} adlar={adlar} onHamle={hamle} />
      )}

      {evre === "oturum" && oturum && !molada && oturum.tip === "uzman_istasyonu" && (
        <ExpertStation
          oturum={oturum}
          ben={ogrenciId}
          adlar={adlar}
          adimAdlari={adimAdlari}
          yazili={ogrenci.tercih_profili.iletisim === "yazili"}
          onHamle={hamle}
        />
      )}
    </article>
  );
}
