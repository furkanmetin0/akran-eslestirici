import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../api";
import { StudentPanel } from "../components/StudentPanel";
import { Isiltilar } from "../components/Illustrations";
import { SinifKoprusu } from "../components/Visuals";
import { tamlayan } from "../ekler";
import type { Cift, Sinif } from "../types";
import { usePolling } from "../usePolling";

const DEMO_OGRENCI = "P7";

const DEMO_ADIMLARI = ["Tercihler", "Isınma oyunu", "Öğretmen kararı", "Uzman istasyonu", "Sınıf köprüsü"];

/** Demo modu: iki öğrenci ekranı tek laptopta yan yana. */
export function DemoPage({ sinif, sifirlamaSayaci }: { sinif: Sinif; sifirlamaSayaci: number }) {
  const [tur, setTur] = useState(0);
  const [cift, setCift] = useState<Cift | null>(null);
  const [oturumId, setOturumId] = useState<string | null>(null);
  // Telefonda iki ekran yan yana sığmaz: hangisinin görüneceğini öğrenci seçer.
  const [mobilEkran, setMobilEkran] = useState<"sol" | "sag">("sol");

  const adlar = useMemo(() => Object.fromEntries(sinif.ogrenciler.map((o) => [o.id, o.ad])), [sinif]);
  const adimAdlari = useMemo(() => Object.fromEntries(sinif.adimlar.map((a) => [a.id, a.ad])), [sinif]);

  // Demo öğrencisinin en iyi çifti: tanıdık akran kuralı ve aşamaya göre backend seçer.
  const ciftGetir = useCallback(async () => {
    const r = await api.eslestir(DEMO_OGRENCI);
    setCift(r.ciftler[0] ?? null);
  }, []);

  useEffect(() => {
    setOturumId(null);
    setTur((t) => t + 1);
  }, [sifirlamaSayaci]);

  useEffect(() => {
    ciftGetir().catch(() => setCift(null));
  }, [ciftGetir, tur]);

  const oturumSorgu = usePolling(oturumId ? () => api.oturum(oturumId, DEMO_OGRENCI) : null, 1500, oturumId ?? "");
  const ogretmen = usePolling(api.ogretmen, 2000);
  const deniz = sinif.ogrenciler.find((o) => o.id === DEMO_OGRENCI);

  const basla = async () => {
    if (oturumId || !cift) return;
    const o = await api.oturumAc(cift.ogrenci_a, cift.ogrenci_b);
    setOturumId(o.id);
  };

  const yeniTur = () => {
    setOturumId(null);
    setTur((t) => t + 1);
  };

  const oturum = oturumSorgu.veri;
  const kopru = ogretmen.veri?.sinif_koprusu;
  const asamaOnerisi = ogretmen.veri?.oneriler.find((x) => x.tur === "asama_gecisi" && x.ogrenci === DEMO_OGRENCI);

  let aktifAdim = 0;
  if (oturum && !oturum.bitti) aktifAdim = oturum.tip === "isinma" ? 1 : 3;
  else if (oturum?.bitti && oturum.tip === "isinma") aktifAdim = 2;
  else if (oturum?.bitti && oturum.tip === "uzman_istasyonu") aktifAdim = 4;
  else if (cift?.oturum_tipi === "uzman_istasyonu") aktifAdim = 3;

  const sag = cift ? (cift.ogrenci_a === DEMO_OGRENCI ? cift.ogrenci_b : cift.ogrenci_a) : "P1";

  return (
    <div className="demo">
      <header className="sayfa__baslik">
        <h1>
          <Isiltilar />
          Birlikte Oyna
        </h1>
        <p>İki öğrencinin ekranı yan yana. Sınıfta her öğrenci kendi tabletinde tek ekranı görür.</p>
      </header>

      <div className="demo__serit">
        <ol className="demo-adimlari" aria-label="Demo akışı">
          {DEMO_ADIMLARI.map((a, i) => (
            <li
              key={a}
              className={i === aktifAdim ? "demo-adimlari__adim demo-adimlari__adim--aktif" : "demo-adimlari__adim"}
              aria-current={i === aktifAdim ? "step" : undefined}
            >
              <span className="demo-adimlari__no">{i + 1}</span>
              {a}
            </li>
          ))}
        </ol>
        <div className="demo__durum" aria-live="polite">
          {oturum?.bitti && oturum.tip === "isinma" && (
            <p>
              {asamaOnerisi
                ? "Öğretmen panelinde aşama geçişi önerisi bekliyor."
                : "Isınma tamamlandı."}{" "}
              <button type="button" className="dugme dugme--kucuk" onClick={yeniTur}>
                Sonraki oturumu hazırla
              </button>
            </p>
          )}
          {oturum?.bitti && oturum.tip === "uzman_istasyonu" && (
            <p>
              Uzman istasyonu tamamlandı.{" "}
              <button type="button" className="dugme dugme--kucuk" onClick={yeniTur}>
                Yeni oturum hazırla
              </button>
            </p>
          )}
          {!oturum && cift && (
            <p>
              Bu turun eşleşmesi: {cift.neden}
            </p>
          )}
        </div>
      </div>

      <div className="ekran-secici" role="tablist" aria-label="Görünen ekran">
        {(["sol", "sag"] as const).map((taraf) => {
          const id = taraf === "sol" ? DEMO_OGRENCI : sag;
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
        <StudentPanel
          key={`${DEMO_OGRENCI}-${tur}`}
          ogrenciId={DEMO_OGRENCI}
          cift={cift}
          oturumId={oturumId}
          tur={tur}
          adlar={adlar}
          adimAdlari={adimAdlari}
          onBasla={basla}
        />
        <StudentPanel
          key={`${sag}-${tur}`}
          ogrenciId={sag}
          cift={cift}
          oturumId={oturumId}
          tur={tur}
          adlar={adlar}
          adimAdlari={adimAdlari}
          onBasla={basla}
        />
      </div>

      {kopru && (
        <section className="demo__kopru" aria-label="Sınıf köprüsü">
          <SinifKoprusu tas={kopru.tas} hedef={kopru.hedef} kucuk />
          {deniz && <p className="demo__kopru-not">Sınıftaki diğer ikililerin taşları da burada birikir.</p>}
        </section>
      )}
    </div>
  );
}
