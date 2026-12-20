import type { ReactElement } from "react";
import { api } from "../api";
import { OkIkon } from "../components/Icons";
import { HaritaResmi, Isiltilar, KesirIkonu, YapbozResmi } from "../components/Illustrations";
import { SinifKoprusu } from "../components/Visuals";
import { useKimlik } from "../giris/kimlik";
import { type Sayfa } from "../sabitler";
import type { Sinif } from "../types";
import { usePolling } from "../usePolling";

/** Etkinlikler: uygulamadaki üç etkinlik, bugünkü plan ve sınıfın ortak köprüsü. */
export function ActivitiesPage({ sinif, git }: { sinif: Sinif; git: (s: Sayfa) => void }) {
  const { ogrenciId: BEN } = useKimlik();
  const eslesme = usePolling(() => api.eslestir(BEN), 4000);
  const kopruSorgu = usePolling(api.kopru, 3000);

  const adlar = Object.fromEntries(sinif.ogrenciler.map((o) => [o.id, o.ad]));
  const adimAdi = Object.fromEntries(sinif.adimlar.map((a) => [a.id, a.ad]));
  const cift = eslesme.veri?.ciftler[0];
  const esId = cift ? (cift.ogrenci_a === BEN ? cift.ogrenci_b : cift.ogrenci_a) : null;
  const kopru = kopruSorgu.veri;

  const etkinlikler: {
    id: string;
    ad: string;
    sure: string;
    metin: string;
    resim: ReactElement;
    hedef: Sayfa;
    dugme: string;
    bugun: boolean;
  }[] = [
    {
      id: "isinma",
      ad: "Isınma: Yarım harita",
      sure: "Yaklaşık 5 dakika",
      metin: "İkiniz de haritanın yarısını görürsünüz. İpuçlarınızı paylaşıp buluşma noktasını birlikte bulursunuz.",
      resim: <HaritaResmi />,
      hedef: "oyna",
      dugme: "Birlikte oyna",
      bugun: cift?.oturum_tipi === "isinma",
    },
    {
      id: "uzman",
      ad: "Uzman istasyonu",
      sure: "Yaklaşık 10 dakika",
      metin: "Bir arkadaş bir kesir adımını anlatır, diğeri dinler. Sonra ortak görevi çözer, anlama kontrolünü yaparsınız.",
      resim: <YapbozResmi />,
      hedef: "oyna",
      dugme: "Birlikte oyna",
      bugun: cift?.oturum_tipi === "uzman_istasyonu",
    },
    {
      id: "teshis",
      ad: "Kısa teşhis",
      sure: "8 soru",
      metin: "Kesirlerde hangi adımda güçlü olduğunu gösterir. Eşleşmeler bu sonuçlara göre yapılır.",
      resim: (
        <span className="etkinlik-satiri__ikon-zemin">
          <KesirIkonu />
        </span>
      ),
      hedef: "teshis",
      dugme: "Teste başla",
      bugun: false,
    },
  ];

  return (
    <div className="sayfa">
      <header className="sayfa__baslik">
        <h1>
          <Isiltilar />
          Etkinlikler
        </h1>
        <p>{sinif.konu} konusunu arkadaşlarınla adım adım çalışırsın.</p>
      </header>

      {cift && esId && (
        <section className="bugun-plani" aria-label="Bugünkü plan">
          <h2>Bugünkü planın</h2>
          <p>
            <strong>{adlar[esId]}</strong> ile {cift.oturum_tipi === "isinma" ? "ısınma oyunu" : "uzman istasyonu"}.
            {cift.odak && ` Konu: ${adimAdi[cift.odak.adim] ?? cift.odak.adim}.`}
          </p>
          <button type="button" className="dugme dugme--ana" onClick={() => git("oyna")}>
            Başla
            <OkIkon />
          </button>
        </section>
      )}

      <ul className="etkinlik-listesi">
        {etkinlikler.map((e) => (
          <li key={e.id} className="etkinlik-satiri">
            <div className="etkinlik-satiri__resim">{e.resim}</div>
            <div className="etkinlik-satiri__metin">
              <h2>
                {e.ad}
                {e.bugun && <span className="etiket">Bugün</span>}
              </h2>
              <p className="etkinlik-satiri__sure">{e.sure}</p>
              <p>{e.metin}</p>
              <button type="button" className="dugme dugme--kucuk" onClick={() => git(e.hedef)}>
                {e.dugme}
              </button>
            </div>
          </li>
        ))}
      </ul>

      {kopru && (
        <section className="kopru-bolumu" aria-labelledby="kopru-baslik">
          <h2 id="kopru-baslik">Sınıf köprüsü</h2>
          <p>
            Her başarılı oturum köprüye bir taş ekler. Şu an {kopru.tas} / {kopru.hedef} taş yerinde
            {kopru.tamamlandi ? "; köprü tamamlandı!" : "."}
          </p>
          <SinifKoprusu tas={kopru.tas} hedef={kopru.hedef} />
        </section>
      )}
    </div>
  );
}
