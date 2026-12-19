import { type ReactElement, useState } from "react";
import { api } from "../api";
import { BEN, type Sayfa } from "../sabitler";
import { OkIkon, RoketIkon } from "../components/Icons";
import {
  type Duygu,
  HaritaResmi,
  HeroSahnesi,
  HeroTepe,
  Isiltilar,
  KesirIkonu,
  KitapIkonu,
  KopruResmi,
  PaletIkonu,
  SekillerIkonu,
  YapbozResmi,
  Yuz,
} from "../components/Illustrations";
import { ProvaTasi } from "../hazirlik/ProvaArkadasiRozeti";
import type { Sinif } from "../types";
import { usePolling } from "../usePolling";

type Renk = "mavi" | "yesil" | "lila" | "seftali";

const DUYGULAR: { id: Duygu; ad: string }[] = [
  { id: "mutlu", ad: "Mutlu" },
  { id: "sakin", ad: "Sakin" },
  { id: "endiseli", ad: "Endişeli" },
  { id: "uzgun", ad: "Üzgün" },
];

export function HomePage({
  sinif,
  git,
  setSade,
  setHareketsiz,
}: {
  sinif: Sinif | null;
  git: (s: Sayfa) => void;
  setSade: (x: boolean) => void;
  setHareketsiz: (x: boolean) => void;
}) {
  const [duygu, setDuygu] = useState<Duygu | null>(null);
  const eslesme = usePolling(sinif ? () => api.eslestir(BEN) : null, 5000, sinif ? "var" : "");
  const ogretmen = usePolling(sinif ? api.ogretmen : null, 5000, sinif ? "var" : "");

  const adlar = Object.fromEntries((sinif?.ogrenciler ?? []).map((o) => [o.id, o.ad]));
  const cift = eslesme.veri?.ciftler[0];
  const esId = cift ? (cift.ogrenci_a === BEN ? cift.ogrenci_b : cift.ogrenci_a) : null;
  const kopru = ogretmen.veri?.sinif_koprusu;

  const kartlar: { ad: string; alt: string; renk: Renk; ikon: ReactElement; hedef: Sayfa }[] = [
    { ad: "Renkleri Keşfet", alt: "Temanı ve ekranını seç", renk: "mavi", ikon: <PaletIkonu />, hedef: "profil" },
    {
      ad: "Eşini Bul",
      alt: esId ? `Bugün ${adlar[esId]} ile eşsin` : "Bugünkü arkadaşını gör",
      renk: "yesil",
      ikon: <SekillerIkonu />,
      hedef: "arkadaslar",
    },
    { ad: "Kesirleri Tanı", alt: "Kısa testle başlangıcını bul", renk: "lila", ikon: <KesirIkonu />, hedef: "teshis" },
    { ad: "Birlikte Anlat", alt: "Sırayla anlatın, köprüye taş koyun", renk: "seftali", ikon: <KitapIkonu />, hedef: "oyna" },
    { ad: "Önce Dene", alt: "Prova arkadaşıyla alıştırma yap", renk: "mavi", ikon: <ProvaTasi boyut={64} />, hedef: "hazirlik" },
  ];

  const birlikte: { ad: string; alt: string; resim: ReactElement; hedef: Sayfa }[] = [
    { ad: "Ortak Oyunlar", alt: "Yarım harita: ipuçlarını birleştirin", resim: <HaritaResmi />, hedef: "oyna" },
    { ad: "Takım Etkinlikleri", alt: "Uzman istasyonu ve ortak görev", resim: <YapbozResmi />, hedef: "etkinlikler" },
    {
      ad: "Sınıf Köprüsü",
      alt: kopru ? `${kopru.tas} / ${kopru.hedef} taş yerinde` : "Her başarı köprüye bir taş",
      resim: <KopruResmi />,
      hedef: "etkinlikler",
    },
  ];

  return (
    <div className="ana-sayfa">
      <section className="hero">
        <HeroTepe />
        <div className="hero__metin">
          <h1 className="hero__baslik">
            <Isiltilar />
            Herkesin yeri var, oyun hep birlikte güzel!
          </h1>
          <p className="hero__alt">Keşfet, paylaş, arkadaşlarınla birlikte öğren.</p>
          <button type="button" className="dugme dugme--ana dugme--buyuk" onClick={() => git("oyna")}>
            <RoketIkon />
            Hemen keşfet
            <OkIkon />
          </button>
        </div>
        <HeroSahnesi />
      </section>

      <section className="bolum" aria-labelledby="bugun-baslik">
        <h2 id="bugun-baslik" className="bolum__baslik bolum__baslik--orta">
          <Isiltilar />
          <span className="masaustu">Bugün birlikte ne yapalım?</span>
          <span className="mobil">Ne yapmak istersin?</span>
          <Isiltilar ters />
        </h2>
        <div className="etkinlik-kartlari">
          {kartlar.map((k) => (
            <button key={k.ad} type="button" className={`etkinlik-karti etkinlik-karti--${k.renk}`} onClick={() => git(k.hedef)}>
              <span className="etkinlik-karti__ikon">{k.ikon}</span>
              <span className="etkinlik-karti__alt-kisim">
                <span className="etkinlik-karti__metin">
                  <span className="etkinlik-karti__ad">{k.ad}</span>
                  <span className="etkinlik-karti__aciklama">{k.alt}</span>
                </span>
                <span className="ok-dairesi">
                  <OkIkon />
                </span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <div className="ana-sayfa__alt">
        <section className="bolum" aria-labelledby="birlikte-baslik">
          <h2 id="birlikte-baslik" className="bolum__baslik">
            <Isiltilar />
            Arkadaşlarınla birlikte
          </h2>
          <div className="resimli-kartlar">
            {birlikte.map((k) => (
              <button key={k.ad} type="button" className="resimli-kart" onClick={() => git(k.hedef)}>
                <span className="resimli-kart__resim">{k.resim}</span>
                <span className="resimli-kart__alt-kisim">
                  <span className="resimli-kart__metin">
                    <span className="resimli-kart__ad">{k.ad}</span>
                    <span className="resimli-kart__aciklama">{k.alt}</span>
                  </span>
                  <span className="ok-dairesi ok-dairesi--cizgi">
                    <OkIkon />
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="bolum duygu-bolumu" aria-labelledby="duygu-baslik">
          <h2 id="duygu-baslik" className="bolum__baslik">
            <Isiltilar />
            Nasıl hissediyorum?
          </h2>
          <div className="duygular" role="radiogroup" aria-labelledby="duygu-baslik">
            {DUYGULAR.map((d) => (
              <button
                key={d.id}
                type="button"
                role="radio"
                aria-checked={duygu === d.id}
                className="duygu"
                onClick={() => setDuygu(d.id)}
              >
                <span className="duygu__yuz">
                  <Yuz duygu={d.id} />
                </span>
                {d.ad}
              </button>
            ))}
          </div>
          {duygu && (
            <div className="duygu-cevabi" aria-live="polite">
              {duygu === "mutlu" && (
                <>
                  <p>Harika! Hazırsan arkadaşınla birlikte oynayabilirsin.</p>
                  <button type="button" className="dugme dugme--kucuk" onClick={() => git("oyna")}>
                    Birlikte oyna
                  </button>
                </>
              )}
              {duygu === "sakin" && (
                <>
                  <p>Güzel. Kendi hızında, istediğin etkinlikle devam edebilirsin.</p>
                  <button type="button" className="dugme dugme--kucuk" onClick={() => git("etkinlikler")}>
                    Etkinliklere bak
                  </button>
                </>
              )}
              {duygu === "endiseli" && (
                <>
                  <p>Bu çok normal. Önce bugün ne olacağını görmek iyi gelebilir. Ekranı da sadeleştirebilirsin.</p>
                  <button type="button" className="dugme dugme--kucuk" onClick={() => setSade(true)}>
                    Görünümü sadeleştir
                  </button>
                </>
              )}
              {duygu === "uzgun" && (
                <>
                  <p>Söylediğin için teşekkürler. İstediğin an mola verebilirsin; öğretmenine de yazabilirsin.</p>
                  <button
                    type="button"
                    className="dugme dugme--kucuk"
                    onClick={() => {
                      setSade(true);
                      setHareketsiz(true);
                    }}
                  >
                    Sakin ekranı aç
                  </button>
                </>
              )}
              <p className="duygu-cevabi__not">Seçimin yalnızca bu ekranda kalır, kimseye gönderilmez.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
