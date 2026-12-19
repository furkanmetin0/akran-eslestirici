import { useCallback, useState } from "react";
import { api } from "../api";
import { Avatar } from "../components/Avatar";
import { OkIkon } from "../components/Icons";
import { type Duygu, Yuz } from "../components/Illustrations";
import { BugunKarti } from "../cocuk-alani/BugunKarti";
import { SinifaAcilmaKarti } from "../cocuk-alani/SinifaAcilmaKarti";
import { TanidikArkadaslar } from "../cocuk-alani/TanidikArkadaslar";
import { YeniAsamaKarti } from "../cocuk-alani/YeniAsamaKarti";
import { YolHaritasi } from "../cocuk-alani/YolHaritasi";
import { useKimlik } from "../giris/kimlik";
import { type Sayfa } from "../sabitler";
import type { Sinif } from "../types";
import { usePolling } from "../usePolling";

/**
 * Çocuk alanı (ana sayfa). Herkes buradan girer; ayrı bir giriş ya da bölüm yoktur.
 * Öğretmen öğrenciyi kademeli programa aldıysa sayfa kendiliğinden yol haritasını,
 * tanıdık arkadaşları ve "Sınıfa açılma" kartını da gösterir.
 * Sade görünümde yalnızca şimdiki görev ve tek düğme üstte kalır; diğer sayfalar altta yazıyla listelenir.
 */

const DUYGULAR: { id: Duygu; ad: string }[] = [
  { id: "mutlu", ad: "Mutlu" },
  { id: "sakin", ad: "Sakin" },
  { id: "endiseli", ad: "Endişeli" },
  { id: "uzgun", ad: "Üzgün" },
];

const DUYGU_CEVABI: Record<Duygu, string> = {
  mutlu: "Harika! Hazırsan arkadaşınla birlikte oynayabilirsin.",
  sakin: "Güzel. Hazır olduğunda “Bugün ne olacak?” kartına bak.",
  endiseli: "Bu çok normal. Önce bugün ne olacağını görmek iyi gelebilir. Ekranı da sadeleştirebilirsin.",
  uzgun: "Söylediğin için teşekkürler. İstediğin an mola verebilirsin; öğretmenine de yazabilirsin.",
};

const OYUN_DUNYASI: { ad: string; alt: string; etiket: string; resim: string; hedef: Sayfa }[] = [
  {
    ad: "Tren Haritası",
    alt: "Yarım ipuçlarını birleştir, doğru istasyonu seç.",
    etiket: "Isınma · 2 kişi",
    resim: "/cizimler/tren-haritasi.jpg",
    hedef: "oyna",
  },
  {
    ad: "Uzay Haritası",
    alt: "Gezegenler arasında ipucu paylaş.",
    etiket: "Isınma · 2 kişi",
    resim: "/cizimler/uzay-haritasi.jpg",
    hedef: "oyna",
  },
  {
    ad: "Kesir İstasyonu",
    alt: "Anlat, dinle, köprü taşını koy.",
    etiket: "Uzman istasyonu",
    resim: "/cizimler/kesir-istasyonu.jpg",
    hedef: "etkinlikler",
  },
];

const OZEL_SAYFALAR: Sayfa[] = ["oyna", "hazirlik", "profil"];

function durumAdi(skor: number) {
  if (skor >= 0.75) return { ad: "Güçlü", sinif: "guclu" };
  if (skor < 0.5) return { ad: "Açık", sinif: "acik" };
  return { ad: "Gelişiyor", sinif: "orta" };
}

export function HomePage({
  sinif,
  git,
  sade,
  setSade,
  setHareketsiz,
  ozel = false,
}: {
  sinif: Sinif | null;
  git: (s: Sayfa) => void;
  sade: boolean;
  setSade: (x: boolean) => void;
  setHareketsiz: (x: boolean) => void;
  /** Adım adım kapıdan girildi: önce "Bugün ne olacak?", Aşama 0'da Keşif ve Hazırlık. */
  ozel?: boolean;
}) {
  const { ogrenciId: BEN } = useKimlik();
  const [duygu, setDuygu] = useState<Duygu | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const plan = usePolling(sinif ? () => api.plan(BEN) : null, 4000, sinif ? "var" : "");
  const acilma = usePolling(
    useCallback(() => api.sinifaAcilma(BEN), []),
    3000,
  );
  const kopruSorgu = usePolling(sinif ? api.kopru : null, 6000, sinif ? "var" : "");

  const ben = sinif?.ogrenciler.find((o) => o.id === BEN);
  const adlar = Object.fromEntries((sinif?.ogrenciler ?? []).map((o) => [o.id, o.ad]));
  const kp = ben?.kademeli_program;
  const kademeli = !!kp?.aktif;
  const asama = acilma.veri?.asama ?? kp?.asama ?? 3;
  const p = plan.veri;
  const kopru = kopruSorgu.veri;
  const odakAdim = p?.var && p.oturum_tipi === "uzman_istasyonu" ? p.odak?.adim : undefined;

  const geriDon = async () => {
    setHata(null);
    try {
      await api.oncekiAsamayaDon(BEN);
      await Promise.all([acilma.yenile(), plan.yenile()]);
    } catch (e) {
      setHata(e instanceof Error ? e.message : "Dönülemedi");
    }
  };

  const selam = p?.var
    ? `Bugün ${p.es_ad} ile ${p.baslik.toLocaleLowerCase("tr")}.${
        p.oturum_tipi === "uzman_istasyonu" && p.odak?.anlatan === BEN ? " Sen anlatacaksın." : ""
      }`
    : (p?.mesaj ?? "Bugünkü planın hazırlanıyor.");

  const benimAlanimTum: { ad: string; alt: string; hedef: Sayfa }[] = [
    { ad: "Oyunlar", alt: "Tren, uzay ve kesir haritaları.", hedef: "oyna" },
    { ad: "Hazırlık köşesi", alt: "Prova arkadaşıyla alıştırma yap.", hedef: "hazirlik" },
    {
      ad: "Köprü taşları",
      alt: kopru ? `${kopru.tas} taş kondu, ${Math.max(0, kopru.hedef - kopru.tas)} taş kaldı.` : "Sınıfın köprüsü.",
      hedef: "etkinlikler",
    },
    { ad: "Arkadaşlarım", alt: "Kim neyi anlatabilir?", hedef: "arkadaslar" },
    { ad: "Profilim", alt: "Karakterim, hazır cümlelerim ve ayarlar.", hedef: "profil" },
  ];
  // Adım adım kapıda yalnızca sade menüdeki sayfalar.
  const benimAlanim = ozel ? benimAlanimTum.filter((k) => OZEL_SAYFALAR.includes(k.hedef)) : benimAlanimTum;

  return (
    <div className={`cocuk-alani${sade ? " cocuk-alani--sade" : ""}`}>
      <section className="karsilama" aria-labelledby="karsilama-baslik">
        {ben && <Avatar id={ben.id} ad={ben.ad} boyut={sade ? 72 : 112} />}
        <div className="karsilama__metin">
          <p className="ust-etiket">
            {kademeli && asama < 3 ? `Bugün Aşama ${asama}` : "Bugünkü planın hazır"}
          </p>
          <h1 id="karsilama-baslik">Merhaba {ben?.ad ?? ""}!</h1>
          <p className="karsilama__alt">{selam}</p>
          <div className="dugme-sirasi">
            <button type="button" className="dugme dugme--ana dugme--buyuk" onClick={() => git("oyna")}>
              Hazırım
              <OkIkon />
            </button>
            {p?.var && (
              <span className="karsilama__es">
                <Avatar id={p.es} ad={p.es_ad} boyut={36} />
                Arkadaşın da hazır olunca başlar.
              </span>
            )}
          </div>
        </div>
      </section>

      {hata && (
        <p className="panel-uyarisi" role="status">
          {hata}
        </p>
      )}

      <div className="cocuk-alani__izgara">
        <div className="cocuk-alani__ana">
          {acilma.veri?.durum === "acildi" && kademeli && (
            <YeniAsamaKarti plan={p ?? null} onHazirim={() => git("oyna")} onDon={geriDon} />
          )}
          {kademeli && asama === 0 && (
            <section className="once-bunlar yuzey" aria-labelledby="once-baslik">
              <h2 id="once-baslik">Önce bunlar</h2>
              <p>Arkadaşınla oynamadan önce uygulamayı tanı ve prova arkadaşıyla dene.</p>
              <div className="dugme-sirasi">
                <button type="button" className="dugme dugme--ana" onClick={() => git("oyna")}>
                  Keşif
                </button>
                <button type="button" className="dugme" onClick={() => git("hazirlik")}>
                  Hazırlık köşesi
                </button>
              </div>
            </section>
          )}
          {p && <BugunKarti plan={p} />}
          {kademeli && <YolHaritasi asama={asama} onGeri={geriDon} />}
        </div>

        <aside className="cocuk-alani__yan">
          {acilma.veri && <SinifaAcilmaKarti veri={acilma.veri} />}
          {kademeli && kp && (
            <TanidikArkadaslar arkadaslar={kp.tanidik_akranlar.map((id) => ({ id, ad: adlar[id] ?? id }))} />
          )}

          <section className="duygu-kutusu yuzey" aria-labelledby="duygu-baslik">
            <h2 id="duygu-baslik">Bugün nasıl hissediyorsun?</h2>
            <p className="aciklama-metni">İsteğe bağlı · Kaydedilmez, kimseye gönderilmez.</p>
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
                <p>{DUYGU_CEVABI[duygu]}</p>
                {(duygu === "endiseli" || duygu === "uzgun") && (
                  <button
                    type="button"
                    className="dugme dugme--kucuk"
                    onClick={() => {
                      setSade(true);
                      if (duygu === "uzgun") setHareketsiz(true);
                    }}
                  >
                    Sade modu aç
                  </button>
                )}
              </div>
            )}
          </section>
        </aside>
      </div>

      {sinif && ben && (
        <section className="yolculuk yuzey" aria-labelledby="yolculuk-baslik">
          <h2 id="yolculuk-baslik">{sinif.konu} yolculuğum</h2>
          <ol className="yolculuk__adimlar">
            {sinif.adimlar.map((a) => {
              const d = durumAdi(ben.skorlar[a.id] ?? 0);
              return (
                <li key={a.id} className={`yolculuk__adim yolculuk__adim--${d.sinif}`}>
                  <b>{a.id}</b>
                  <span>{a.ad}</span>
                  <span className="yolculuk__durum">
                    {d.ad}
                    {odakAdim === a.id ? " · bugün" : ""}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="aciklama-metni">Bu harita yalnızca sana görünür.</p>
        </section>
      )}

      {sade ? (
        <nav className="diger-sayfalar" aria-label="Diğer sayfalar">
          <h2>Diğer sayfalar</h2>
          <ul>
            {benimAlanim.map((k) => (
              <li key={k.ad}>
                <a
                  href={`#${k.hedef}`}
                  onClick={(e) => {
                    e.preventDefault();
                    git(k.hedef);
                  }}
                >
                  {k.ad}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ) : (
        <>
          <section className="bolum" aria-labelledby="alan-baslik">
            <h2 id="alan-baslik">Benim alanım</h2>
            <div className="alan-kartlari">
              {benimAlanim.map((k, i) => (
                <button
                  key={k.ad}
                  type="button"
                  className={`alan-karti alan-karti--${i % 5}`}
                  onClick={() => git(k.hedef)}
                >
                  <span className="alan-karti__ad">{k.ad}</span>
                  <span className="alan-karti__alt">{k.alt}</span>
                  <span className="ok-dairesi" aria-hidden="true">
                    <OkIkon />
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="bolum" aria-labelledby="dunya-baslik">
            <h2 id="dunya-baslik">Oyun dünyası</h2>
            <div className="oyun-dunyasi">
              {OYUN_DUNYASI.map((o) => (
                <button key={o.ad} type="button" className="oyun-karti" onClick={() => git(o.hedef)}>
                  <img src={o.resim} alt="" loading="lazy" />
                  <span className="oyun-karti__metin">
                    <span className="oyun-karti__etiket">{o.etiket}</span>
                    <span className="oyun-karti__ad">{o.ad}</span>
                    <span className="oyun-karti__alt">{o.alt}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
