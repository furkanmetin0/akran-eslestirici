import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../api";
import { Isiltilar } from "../components/Illustrations";
import { tamlayan } from "../ekler";
import { ArkadasimSeridi } from "../canli/ArkadasimSeridi";
import { BaglantiDurumu } from "../canli/BaglantiDurumu";
import { BeklemeEkrani } from "../canli/BeklemeEkrani";
import { CevrimiciOyna } from "../canli/CevrimiciOyna";
import { DavetKarti } from "../canli/DavetKarti";
import { MesajKutusu } from "../canli/MesajKutusu";
import { useCanli } from "../canli/useCanli";
import { useKimlik } from "../giris/kimlik";
import type { Sayfa } from "../sabitler";
import { KesifEkrani } from "./KesifEkrani";
import type { AkisAdimId, Cift, Sinif } from "../types";
import { usePolling } from "../usePolling";
import { AdimRehberi } from "./adim-rehberi/AdimRehberi";
import { AdimSeridi } from "./AdimSeridi";
import { OgrenciEkrani } from "./OgrenciEkrani";
import { OgretmenKarari } from "./OgretmenKarari";
import { SinifKoprusuAdimi } from "./SinifKoprusuAdimi";

/**
 * Birlikte Oyna sayfası.
 * Öğrenci kendi cihazında yalnızca kendi ekranını görür; arkadaşının hamleleri canlı bağlantıyla
 * gelir (canli/useCanli.ts). Akış: Çevrimiçi oyna → (bekleme) → davet → oturum.
 * Öğretmende iki ekran yan yana durur ("İzleme / demo görünümü"); öğretmen kararı kartı ve
 * demo kısayolları da yalnızca öğretmendedir.
 *
 * Adımlar ve dosyaları:
 *   1 Tercihler        TercihlerAdimi.tsx, BugunPlani.tsx
 *   2 Isınma oyunu     IsinmaOyunu.tsx
 *   3 Öğretmen kararı  OgretmenKarari.tsx
 *   4 Uzman istasyonu  UzmanIstasyonu.tsx
 *   5 Sınıf köprüsü    SinifKoprusuAdimi.tsx
 * Hangi adımın aktif olduğunu backend hesaplar (AdimSeridi.tsx, /api/play/flow).
 */
export function BirlikteOynaSayfasi({
  sinif,
  sifirlamaSayaci,
  git,
}: {
  sinif: Sinif;
  sifirlamaSayaci: number;
  git: (s: Sayfa) => void;
}) {
  const { ogrenciId: BEN, ogretmen, ozel } = useKimlik();
  if (!ogretmen) return <OgrenciCanliSayfasi sinif={sinif} ben={BEN} ozel={ozel} git={git} />;
  return <IzlemeGorunumu sinif={sinif} sifirlamaSayaci={sifirlamaSayaci} ben={BEN} />;
}

/** Öğrencinin kendi cihazı: yalnızca kendi paneli ve küçük bir "Arkadaşım" şeridi. */
function OgrenciCanliSayfasi({
  sinif,
  ben,
  ozel,
  git,
}: {
  sinif: Sinif;
  ben: string;
  ozel: boolean;
  git: (s: Sayfa) => void;
}) {
  const canli = useCanli(ben);
  const [kapatilan, setKapatilan] = useState<string | null>(null);
  const [secili, setSecili] = useState<AkisAdimId | null>(null);
  const akis = usePolling(useCallback(() => api.akis(ben), [ben]), 3000, ben);
  const adlar = useMemo(() => Object.fromEntries(sinif.ogrenciler.map((o) => [o.id, o.ad])), [sinif]);
  const adimAdlari = useMemo(() => Object.fromEntries(sinif.adimlar.map((a) => [a.id, a.ad])), [sinif]);
  const benim = sinif.ogrenciler.find((o) => o.id === ben);
  const asama = benim?.kademeli_program.aktif ? benim.kademeli_program.asama : null;
  const o = canli.oturum && canli.oturum.id !== kapatilan ? canli.oturum : null;
  const es = o?.ogrenciler.find((x) => x !== ben);
  const arkadas = canli.arkadas ?? (es ? { id: es, ad: adlar[es] ?? es, bagli: false } : null);
  const duraklatildi = o?.durum === "duraklatildi";
  // Adım adım kapı: oturum dışındayken ekranda tek iş (şerit ve köprü gizli).
  const tekIs = ozel && !o;

  return (
    <div className="demo demo--ogrenci">
      <header className="sayfa__baslik">
        <h1>
          <Isiltilar />
          Birlikte Oyna
        </h1>
        {!tekIs && <p>Arkadaşınla, her biriniz kendi cihazında oynar. Her adımda ne olacağını önceden görürsün.</p>}
      </header>

      {!tekIs && <AdimSeridi akis={akis.veri} secili={secili} onSec={setSecili} />}
      {secili && <AdimRehberi adim={secili} ogrenci={ben} onKapat={() => setSecili(null)} />}

      {canli.hata && (
        <p className="canli-not" role="status">
          {canli.hata}{" "}
          <button type="button" className="dugme dugme--kucuk dugme--sessiz" onClick={canli.hatayiUnut}>
            Tamam
          </button>
        </p>
      )}
      {canli.kapanis && !canli.davet && (
        <p className="canli-not" role="status">
          {canli.kapanis}{" "}
          <button type="button" className="dugme dugme--kucuk dugme--sessiz" onClick={canli.kapanisiUnut}>
            Tamam
          </button>
        </p>
      )}

      {o ? (
        <div className="canli-oturum">
          {arkadas && <ArkadasimSeridi ben={ben} arkadas={arkadas} oturum={o} mesajlar={canli.mesajlar} />}
          <BaglantiDurumu baglanti={canli.baglanti} duraklatildi={duraklatildi} arkadasAd={arkadas?.ad} />
          <div className="demo__paneller demo__paneller--tek">
            <OgrenciEkrani
              key={o.id}
              ogrenciId={ben}
              cift={null}
              oturumId={o.id}
              canliOturum={o}
              adlar={adlar}
              adimAdlari={adimAdlari}
              onBasla={async () => {}}
            />
          </div>
          {!o.bitti && benim && (
            <MesajKutusu
              ben={ben}
              adlar={adlar}
              iletisim={benim.tercih_profili.iletisim}
              // Oyunun kendi hazır cümleleri oyun panelinde (sırayı geçirir); burada yalnızca sohbet.
              kaliplar={canli.kaliplar.filter((k) => !(o.oyun?.hazir_cumleler ?? []).includes(k))}
              yaziIzni={canli.yaziIzni}
              mesajlar={canli.mesajlar}
              pasif={duraklatildi}
              onGonder={(tur, deger) => canli.gonder({ tip: "mesaj", oturum_id: o.id, tur, deger })}
            />
          )}
          {o.bitti && (
            <div className="dugme-sirasi">
              <button type="button" className="dugme dugme--ana" onClick={() => setKapatilan(o.id)}>
                Yeni oyun
              </button>
            </div>
          )}
        </div>
      ) : canli.davet ? (
        <DavetKarti
          davet={canli.davet}
          ben={ben}
          onYanit={(kabul) => canli.gonder({ tip: "davet_yanit", davet_id: canli.davet!.davet_id, kabul })}
        />
      ) : canli.varlik === "hazir_bekliyor" ? (
        <BeklemeEkrani metin={canli.metin} onCik={() => canli.gonder({ tip: "hazir_degilim" })} git={git} />
      ) : asama === 0 ? (
        <div className="canli-oturum">
          <KesifEkrani ogrenciId={ben} onDegisti={akis.yenile} />
          <p className="canli-not">
            Arkadaşınla oynamadan önce Keşif ve Hazırlık köşesi.{" "}
            <button type="button" className="dugme dugme--kucuk" onClick={() => git("hazirlik")}>
              Hazırlık köşesine git
            </button>
          </p>
        </div>
      ) : (
        <CevrimiciOyna
          kod={canli.kod}
          onHazirim={() => canli.gonder({ tip: "hazirim" })}
          onKodOlustur={() => canli.gonder({ tip: "kod_olustur" })}
          onKodaKatil={(kod) => canli.gonder({ tip: "koda_katil", kod })}
        />
      )}

      {!tekIs && <SinifKoprusuAdimi yeniTasVurgusu={!!o?.bitti && o.tip === "uzman_istasyonu"} />}
    </div>
  );
}

/** Öğretmen: iki öğrencinin ekranı yan yana (salt izleme ve demo). */
function IzlemeGorunumu({ sinif, sifirlamaSayaci, ben }: { sinif: Sinif; sifirlamaSayaci: number; ben: string }) {
  const BEN = ben;
  const [tur, setTur] = useState(0);
  const [cift, setCift] = useState<Cift | null>(null);
  const [oturumId, setOturumId] = useState<string | null>(null);
  // Telefonda iki ekran yan yana sığmaz: hangisinin görüneceğini öğrenci seçer.
  const [mobilEkran, setMobilEkran] = useState<"sol" | "sag">("sol");
  // Şeritte tıklanan adım: rehber paneli açılır. null ise panel kapalı.
  const [secili, setSecili] = useState<AkisAdimId | null>(null);

  const adlar = useMemo(() => Object.fromEntries(sinif.ogrenciler.map((o) => [o.id, o.ad])), [sinif]);
  const adimAdlari = useMemo(() => Object.fromEntries(sinif.adimlar.map((a) => [a.id, a.ad])), [sinif]);

  // Demo öğrencisinin en iyi çifti: tanıdık akran kuralı ve aşamaya göre backend seçer.
  const ciftGetir = useCallback(async () => {
    const r = await api.eslestir(BEN);
    setCift(r.ciftler[0] ?? null);
  }, []);

  useEffect(() => {
    setOturumId(null);
    setTur((t) => t + 1);
  }, [sifirlamaSayaci]);

  useEffect(() => {
    ciftGetir().catch(() => setCift(null));
  }, [ciftGetir, tur]);

  const akis = usePolling(useCallback(() => api.akis(BEN), []), 1500, tur);
  const oturumSorgu = usePolling(oturumId ? () => api.oturum(oturumId, BEN) : null, 1500, oturumId ?? "");
  const oturum = oturumSorgu.veri;


  const basla = async () => {
    if (oturumId || !cift) return;
    const o = await api.oturumAc(cift.ogrenci_a, cift.ogrenci_b);
    setOturumId(o.id);
  };

  const yeniTur = () => {
    setOturumId(null);
    setTur((t) => t + 1);
  };

  // Sunum kısayolu: backend demoyu baştan kurar ve hedef adıma kadar gerçek hamlelerle ilerletir.
  const adimaAtla = async (adim: AkisAdimId) => {
    const r = await api.demoAtla(adim, BEN);
    setOturumId(r.oturum);
    setTur((t) => t + 1);
    await akis.yenile();
  };

  // Açık bir oturum varsa sağ panel o oturumdaki arkadaştır; yoksa bu turun en iyi eşi.
  // (Oturumdan sonra skorlar değişir ve en iyi eş başkası olabilir.)
  const oturumdakiEs = oturum?.ogrenciler.find((x) => x !== BEN);
  const sag = oturumdakiEs ?? (cift ? (cift.ogrenci_a === BEN ? cift.ogrenci_b : cift.ogrenci_a) : "P1");
  const aktif = akis.veri?.aktif;
  const isinmaBitti = oturum?.bitti && oturum.tip === "isinma";
  const uzmanBitti = oturum?.bitti && oturum.tip === "uzman_istasyonu";
  // Öğretmen kartı ısınmadan sonra görünür ve karar verilene kadar (ya da geri alınabilir olduğu sürece) kalır.
  const kararGoster = aktif === "ogretmen_karari" || (isinmaBitti && aktif !== "isinma");

  return (
    <div className="demo">
      <header className="sayfa__baslik">
        <h1>
          <Isiltilar />
          Birlikte Oyna
        </h1>
        <p>İzleme / demo görünümü: iki öğrencinin ekranı yan yana. Sınıfta her öğrenci kendi cihazında tek ekranı görür.</p>
      </header>

      <AdimSeridi akis={akis.veri} secili={secili} onSec={setSecili} />

      {secili && (
        <AdimRehberi
          adim={secili}
          ogrenci={BEN}
          onKapat={() => setSecili(null)}
          onAtla={adimaAtla}
        />
      )}

      <div className="demo__durum" aria-live="polite">
        {isinmaBitti && (
          <p>
            Isınma tamamlandı.{" "}
            {aktif === "ogretmen_karari"
              ? "Öğretmenin kararı bekleniyor."
              : "Öğretmenin kararı verildi; sıradaki oturum hazırlanabilir."}{" "}
            <button type="button" className="dugme dugme--kucuk" onClick={yeniTur}>
              Sonraki oturumu hazırla
            </button>
          </p>
        )}
        {uzmanBitti && (
          <p>
            Uzman istasyonu tamamlandı ve köprüye taş eklendi.{" "}
            <button type="button" className="dugme dugme--kucuk" onClick={yeniTur}>
              Yeni oturum hazırla
            </button>
          </p>
        )}
        {!oturum && cift && <p>Bu turun eşleşmesi: {cift.neden}</p>}
      </div>

      {kararGoster && <OgretmenKarari ogrenciId={BEN} onDegisti={akis.yenile} />}

      <div className="ekran-secici" role="tablist" aria-label="Görünen ekran">
        {(["sol", "sag"] as const).map((taraf) => {
          const id = taraf === "sol" ? BEN : sag;
          return (
            <button
              key={taraf}
              type="button"
              role="tab"
              aria-selected={mobilEkran === taraf}
              className="ekran-secici__oge"
              onClick={() => setMobilEkran(taraf)}
            >
              {adlar[id] ? `${tamlayan(adlar[id])} ekranı` : "Ekran"}
            </button>
          );
        })}
      </div>

      <div className={`demo__paneller demo__paneller--${mobilEkran}`}>
        <OgrenciEkrani
          key={`${BEN}-${tur}`}
          ogrenciId={BEN}
          cift={cift}
          oturumId={oturumId}
          adlar={adlar}
          adimAdlari={adimAdlari}
          onBasla={basla}
        />
        <OgrenciEkrani
          key={`${sag}-${tur}`}
          ogrenciId={sag}
          cift={cift}
          oturumId={oturumId}
          adlar={adlar}
          adimAdlari={adimAdlari}
          onBasla={basla}
        />
      </div>

      <SinifKoprusuAdimi yeniTasVurgusu={!!uzmanBitti} />
    </div>
  );
}
