import { useCallback, useEffect, useRef, useState } from "react";
import { api, type HamleTuru } from "../api";
import type { Cift, Oturum, TercihProfili } from "../types";
import { basariSesi, siraSesi } from "../ses";
import { usePolling } from "../usePolling";
import { UzmanIstasyonu } from "./UzmanIstasyonu";
import { TercihlerAdimi } from "./TercihlerAdimi";
import { BugunPlani } from "./BugunPlani";
import { HazirimDugmesi, sonrakiAsamaMetni } from "./HazirimDugmesi";
import { KesifEkrani } from "./KesifEkrani";
import { IsinmaOyunu } from "./IsinmaOyunu";

type Evre = "tercih" | "plan" | "oturum";

/** Tek bir öğrencinin ekranı. Demo modunda iki tanesi yan yana durur. */
export function OgrenciEkrani({
  ogrenciId,
  cift,
  oturumId,
  adlar,
  adimAdlari,
  onBasla,
  canliOturum,
}: {
  /** Canlı modda oturum WebSocket'ten gelir; REST yoklaması yapılmaz. */
  canliOturum?: Oturum | null;
  ogrenciId: string;
  cift: Cift | null;
  oturumId: string | null;
  adlar: Record<string, string>;
  adimAdlari: Record<string, string>;
  onBasla: () => Promise<void>;
}) {
  // Demo kısayoluyla açık bir oturuma gelindiyse ekran doğrudan oturumla açılır.
  const [evre, setEvre] = useState<Evre>(oturumId ? "oturum" : "tercih");
  const [bekliyor, setBekliyor] = useState(false);
  const [uyari, setUyari] = useState<string | null>(null);


  const ogrenciSorgu = usePolling(useCallback(() => api.ogrenci(ogrenciId), [ogrenciId]), 2000, ogrenciId);
  const ogrenci = ogrenciSorgu.veri;

  const canliMod = canliOturum !== undefined;
  const oturumSorgu = usePolling(
    oturumId && !canliMod ? () => api.oturum(oturumId, ogrenciId) : null,
    1000,
    oturumId ?? "",
  );
  const oturum = canliMod ? canliOturum : oturumSorgu.veri;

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
  const iletisim = ogrenci.tercih_profili.iletisim;
  const ayrildi = !!oturum?.ayrilan;
  // Kademeli programda (aşama 0-2) öğrenci bir sonraki aşamaya hazır olduğunu kendisi söyler.
  const hazirimDugmesi =
    asama !== null && asama < 3 ? (
      <HazirimDugmesi
        ogrenciId={ogrenciId}
        hazirim={!!ogrenci.katilim.hazirim}
        sonrakiAsama={sonrakiAsamaMetni(asama)}
        onDegisti={ogrenciSorgu.yenile}
      />
    ) : null;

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
        {evre === "oturum" && oturum && !oturum.bitti && !molada && (
          <button type="button" className="dugme dugme--mola" onClick={() => hamle("mola")}>
            Mola ver
          </button>
        )}
      </header>

      {uyari && (
        <p className="panel-uyarisi" role="status">
          {uyari}
        </p>
      )}

      {evre === "tercih" && (
        <TercihlerAdimi ogrenci={ogrenci} onDegistir={tercihDegistir} onDevam={() => setEvre("plan")} ek={hazirimDugmesi} />
      )}

      {evre === "plan" && asama === 0 && <KesifEkrani ogrenciId={ogrenciId} onDegisti={ogrenciSorgu.yenile} />}

      {evre === "plan" &&
        asama !== 0 &&
        (cift && es ? (
          <BugunPlani
            ben={ogrenciId}
            es={es}
            hazirNotu={oturumId ? `${adlar[es]} hazır, seni bekliyor.` : undefined}
            hazirlikOner={asama !== null && asama <= 1}
            onBasla={basla}
            onGeri={() => setEvre("tercih")}
            bekliyor={bekliyor}
          />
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
          <p>Bugünlük yeterli geldiyse oturumu bitirebilirsin. Açıklama yapman gerekmez, bir sonraki sefere kaldığın yerden başlarsın.</p>
          <div className="dugme-sirasi">
            <button type="button" className="dugme dugme--ana" onClick={() => hamle("devam")}>
              Devam et
            </button>
            <button type="button" className="dugme dugme--sessiz" onClick={() => hamle("ayril")}>
              Bugünlük bitir
            </button>
          </div>
        </section>
      )}

      {evre === "oturum" && oturum && ayrildi && (
        <section className="mola-karti" aria-live="polite">
          <h3>Bugünlük bu kadar</h3>
          <p>
            {oturum.ayrilan === ogrenciId
              ? "Oturumu bugünlük bitirdin. Teşekkürler; istediğin zaman yeniden başlayabilirsin."
              : "Arkadaşın bugünlük oturumu bitirdi. Birlikte çalıştığın için teşekkürler."}
          </p>
        </section>
      )}

      {evre === "oturum" && oturum && esMolada && (
        <p className="es-mola-notu" role="status">
          Arkadaşın kısa bir mola verdi. Hazır olunca devam edeceksiniz.
        </p>
      )}

      {evre === "oturum" && oturum && !molada && !ayrildi && oturum.tip === "isinma" && (
        <IsinmaOyunu
          oturum={oturum}
          ben={ogrenciId}
          adlar={adlar}
          iletisim={iletisim}
          onHamle={hamle}
          basariEki={hazirimDugmesi}
        />
      )}

      {evre === "oturum" && oturum && !molada && !ayrildi && oturum.tip === "uzman_istasyonu" && (
        <UzmanIstasyonu
          oturum={oturum}
          ben={ogrenciId}
          adlar={adlar}
          adimAdlari={adimAdlari}
          iletisim={iletisim}
          onHamle={hamle}
          onYenile={oturumSorgu.yenile}
        />
      )}
    </article>
  );
}
