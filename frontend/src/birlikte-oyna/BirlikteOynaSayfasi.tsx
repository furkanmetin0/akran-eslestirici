import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../api";
import { Isiltilar } from "../components/Illustrations";
import { tamlayan } from "../ekler";
import { useKimlik } from "../giris/kimlik";
import type { AkisAdimId, Cift, Sinif } from "../types";
import { usePolling } from "../usePolling";
import { AdimRehberi } from "./adim-rehberi/AdimRehberi";
import { AdimSeridi } from "./AdimSeridi";
import { OgrenciEkrani } from "./OgrenciEkrani";
import { OgretmenKarari } from "./OgretmenKarari";
import { SinifKoprusuAdimi } from "./SinifKoprusuAdimi";

/**
 * Birlikte Oyna sayfası.
 * Öğrenci kendi cihazında yalnızca kendi ekranını görür. Öğretmende iki ekran yan yana durur
 * ("İzleme / demo görünümü"); öğretmen kararı kartı ve demo kısayolları da yalnızca öğretmendedir.
 *
 * Adımlar ve dosyaları:
 *   1 Tercihler        TercihlerAdimi.tsx, BugunPlani.tsx
 *   2 Isınma oyunu     IsinmaOyunu.tsx
 *   3 Öğretmen kararı  OgretmenKarari.tsx
 *   4 Uzman istasyonu  UzmanIstasyonu.tsx
 *   5 Sınıf köprüsü    SinifKoprusuAdimi.tsx
 * Hangi adımın aktif olduğunu backend hesaplar (AdimSeridi.tsx, /api/play/flow).
 */
export function BirlikteOynaSayfasi({ sinif, sifirlamaSayaci }: { sinif: Sinif; sifirlamaSayaci: number }) {
  const { ogrenciId: BEN, ogretmen } = useKimlik();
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

  // Öğrenci cihazı: arkadaşı kendi cihazında oturumu açtıysa aynı oturuma katılır.
  const sonOturum = akis.veri?.son_oturum;
  useEffect(() => {
    if (ogretmen || oturumId || !sonOturum) return;
    let iptal = false;
    api
      .oturum(sonOturum, BEN)
      .then((o) => {
        if (!iptal && !o.bitti) setOturumId(o.id);
      })
      .catch(() => {});
    return () => {
      iptal = true;
    };
  }, [ogretmen, oturumId, sonOturum, BEN]);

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
        <p>
          {ogretmen
            ? "İzleme / demo görünümü: iki öğrencinin ekranı yan yana. Sınıfta her öğrenci kendi cihazında tek ekranı görür."
            : "Arkadaşınla birlikte oyna. Her adımda ne olacağını önceden görürsün."}
        </p>
      </header>

      <AdimSeridi akis={akis.veri} secili={secili} onSec={setSecili} />

      {secili && (
        <AdimRehberi
          adim={secili}
          ogrenci={BEN}
          onKapat={() => setSecili(null)}
          onAtla={ogretmen ? adimaAtla : undefined}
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

      {ogretmen && kararGoster && <OgretmenKarari ogrenciId={BEN} onDegisti={akis.yenile} />}

      {!ogretmen && (
        <div className="demo__paneller demo__paneller--tek">
          <OgrenciEkrani
            key={`${BEN}-${tur}`}
            ogrenciId={BEN}
            cift={cift}
            oturumId={oturumId}
            adlar={adlar}
            adimAdlari={adimAdlari}
            onBasla={basla}
          />
        </div>
      )}

      {ogretmen && (
      <>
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
      </>
      )}

      <SinifKoprusuAdimi yeniTasVurgusu={!!uzmanBitti} />
    </div>
  );
}
