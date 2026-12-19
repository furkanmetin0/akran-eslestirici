import { type ReactElement, useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";
import { Avatar } from "./components/Avatar";
import { Background } from "./components/Background";
import {
  ArkadasIkon,
  AsagiIkon,
  AyIkon,
  EvIkon,
  GozIkon,
  HazirlikIkon,
  KapatIkon,
  MenuIkon,
  OgretmenIkon,
  OyunIkon,
  ProfilIkon,
  SesIkon,
  TakvimIkon,
} from "./components/Icons";
import { Logo } from "./components/Illustrations";
import { ActivitiesPage } from "./pages/ActivitiesPage";
import { BirlikteOynaSayfasi } from "./birlikte-oyna/BirlikteOynaSayfasi";
import { HazirlikSayfasi } from "./hazirlik/HazirlikSayfasi";
import { DiagnosePage } from "./pages/DiagnosePage";
import { FriendsPage } from "./pages/FriendsPage";
import { HomePage } from "./pages/HomePage";
import { ProfilePage } from "./pages/ProfilePage";
import { TeacherPage } from "./pages/TeacherPage";
import { BEN, type Sayfa, SAYFALAR } from "./sabitler";
import { sesAyarla } from "./ses";
import type { Sinif } from "./types";
import { usePolling } from "./usePolling";


const UST_MENU: { id: Sayfa; ad: string; ikon: () => ReactElement }[] = [
  { id: "kesfet", ad: "Keşfet", ikon: EvIkon },
  { id: "oyna", ad: "Birlikte Oyna", ikon: OyunIkon },
  { id: "hazirlik", ad: "Hazırlık", ikon: HazirlikIkon },
  { id: "etkinlikler", ad: "Etkinlikler", ikon: TakvimIkon },
  { id: "arkadaslar", ad: "Arkadaşlarım", ikon: ArkadasIkon },
  { id: "ogretmen", ad: "Öğretmen", ikon: OgretmenIkon },
];

const ALT_MENU: { id: Sayfa; ad: string; ikon: () => ReactElement }[] = [
  { id: "kesfet", ad: "Ana Sayfa", ikon: EvIkon },
  { id: "oyna", ad: "Oyunlar", ikon: OyunIkon },
  { id: "hazirlik", ad: "Hazırlık", ikon: HazirlikIkon },
  { id: "arkadaslar", ad: "Arkadaşlar", ikon: ArkadasIkon },
  { id: "profil", ad: "Profil", ikon: ProfilIkon },
];

function sayfaOku(): Sayfa {
  const h = window.location.hash.replace("#", "");
  if (h === "demo") return "oyna"; // eski bağlantılar
  return (SAYFALAR as string[]).includes(h) ? (h as Sayfa) : "kesfet";
}

export default function App() {
  const [sayfa, setSayfa] = useState<Sayfa>(sayfaOku);
  const [sade, setSade] = useState(() => depoOku("kopruacik-sade") === "1");
  const [hareketsiz, setHareketsiz] = useState(() => depoOku("kopruacik-hareketsiz") === "1");
  const [sesKapali, setSesKapali] = useState(() => depoOku("kopruacik-ses") === "0");
  const [menuAcik, setMenuAcik] = useState(false);
  const [profilAcik, setProfilAcik] = useState(false);
  const [sinif, setSinif] = useState<Sinif | null>(null);
  const [sifirlamaSayaci, setSifirlamaSayaci] = useState(0);
  const [bildirim, setBildirim] = useState<string | null>(null);
  const saglik = usePolling(api.saglik, 5000);
  const profilRef = useRef<HTMLDivElement>(null);

  const [sinifHatasi, setSinifHatasi] = useState<string | null>(null);
  const sinifGetir = useCallback(
    () =>
      api
        .sinif()
        .then((s) => {
          setSinif(s);
          setSinifHatasi(null);
        })
        .catch((e: Error) => setSinifHatasi(e.message || "bilinmeyen hata")),
    [],
  );

  useEffect(() => {
    sinifGetir();
  }, [sinifGetir, sifirlamaSayaci]);

  // Sınıf yüklenemediyse sunucu açılana kadar 3 saniyede bir yeniden dener.
  useEffect(() => {
    if (sinif && !sinifHatasi) return;
    const z = window.setInterval(sinifGetir, 3000);
    return () => window.clearInterval(z);
  }, [sinif, sinifHatasi, sinifGetir]);

  useEffect(() => {
    const dinle = () => {
      setSayfa(sayfaOku());
      setMenuAcik(false);
      setProfilAcik(false);
    };
    window.addEventListener("hashchange", dinle);
    return () => window.removeEventListener("hashchange", dinle);
  }, []);

  useEffect(() => {
    depoYaz("kopruacik-sade", sade ? "1" : "0");
    document.documentElement.classList.toggle("sade", sade);
  }, [sade]);

  useEffect(() => {
    depoYaz("kopruacik-hareketsiz", hareketsiz ? "1" : "0");
    document.documentElement.classList.toggle("hareketsiz", hareketsiz);
  }, [hareketsiz]);

  useEffect(() => {
    depoYaz("kopruacik-ses", sesKapali ? "0" : "1");
    sesAyarla(!sesKapali);
  }, [sesKapali]);

  useEffect(() => {
    if (!bildirim) return;
    const z = window.setTimeout(() => setBildirim(null), 3000);
    return () => window.clearTimeout(z);
  }, [bildirim]);

  // Profil menüsü dışarı tıklayınca ya da Esc ile kapanır.
  useEffect(() => {
    if (!profilAcik && !menuAcik) return;
    const tikla = (e: MouseEvent) => {
      if (profilRef.current && !profilRef.current.contains(e.target as Node)) setProfilAcik(false);
    };
    const tus = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setProfilAcik(false);
        setMenuAcik(false);
      }
    };
    document.addEventListener("mousedown", tikla);
    document.addEventListener("keydown", tus);
    return () => {
      document.removeEventListener("mousedown", tikla);
      document.removeEventListener("keydown", tus);
    };
  }, [profilAcik, menuAcik]);

  const git = useCallback((s: Sayfa) => {
    if (window.location.hash !== `#${s}`) window.location.hash = s;
    setSayfa(s);
    setMenuAcik(false);
    setProfilAcik(false);
    window.scrollTo({ top: 0 });
  }, []);

  const sifirla = async () => {
    setMenuAcik(false);
    setProfilAcik(false);
    try {
      await api.sifirla();
      setSifirlamaSayaci((n) => n + 1);
      setBildirim("Demo başa alındı.");
    } catch {
      setBildirim("Sıfırlanamadı: sunucuya ulaşılamıyor.");
    }
  };

  // Eski iskelet de /api/saglik cevabı verir ama "surum" alanı yoktur: o durumda yeni uçlar çalışmaz.
  const eskiBackend = !!saglik.veri && saglik.veri.surum !== "kopruacik-mvp";
  const baglanti = saglik.veri ? (eskiBackend ? "eski" : "bagli") : saglik.hata ? "kopuk" : "bekleniyor";
  const baglantiYazisi =
    baglanti === "bagli"
      ? saglik.veri?.llm
        ? "Yapay zekâ bağlı"
        : "Hazır kartlarla çalışıyor"
      : baglanti === "eski"
        ? "Eski backend çalışıyor"
        : baglanti === "kopuk"
          ? "Sunucu kapalı"
          : "Bağlanıyor";

  const ben = sinif?.ogrenciler.find((o) => o.id === BEN);
  const ayarlar = { sade, setSade, hareketsiz, setHareketsiz, sesKapali, setSesKapali };

  const ayarDugmeleri = (
    <>
      <button type="button" className="ayar" aria-pressed={sesKapali} onClick={() => setSesKapali((x) => !x)}>
        <SesIkon kapali={sesKapali} />
        {sesKapali ? "Sesi aç" : "Sesi kapat"}
      </button>
      <button type="button" className="ayar" aria-pressed={hareketsiz} onClick={() => setHareketsiz((x) => !x)}>
        <AyIkon />
        Hareketi azalt
      </button>
      <button type="button" className="ayar" aria-pressed={sade} onClick={() => setSade((x) => !x)}>
        <GozIkon />
        Sade mod
      </button>
    </>
  );

  const ekMenu = (
    <>
      <button type="button" className="menu-ogesi" onClick={() => git("profil")}>
        Profilim ve tercihlerim
      </button>
      <button type="button" className="menu-ogesi" onClick={() => git("ogretmen")}>
        Öğretmen paneli
      </button>
      <button type="button" className="menu-ogesi" onClick={() => git("teshis")}>
        Kısa teşhis
      </button>
      <button type="button" className="menu-ogesi" onClick={sifirla}>
        Demoyu baştan al
      </button>
      <p className={`baglanti baglanti--${baglanti}`}>{baglantiYazisi}</p>
    </>
  );

  return (
    <>
      <Background sade={sade} />
      <a className="atla" href="#ana-icerik">
        İçeriğe geç
      </a>

      <header className="ust">
        <div className="ust__ic">
          <a
            className="marka"
            href="#kesfet"
            onClick={(e) => {
              e.preventDefault();
              git("kesfet");
            }}
          >
            <Logo />
            <span className="marka__ad">KöprüAçık</span>
          </a>

          <nav className="ana-menu" aria-label="Ana menü">
            {UST_MENU.map(({ id, ad, ikon: I }) => (
              <a
                key={id}
                href={`#${id}`}
                className="ana-menu__oge"
                aria-current={sayfa === id ? "page" : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  git(id);
                }}
              >
                <I />
                {ad}
              </a>
            ))}
          </nav>

          <div className="ayarlar" role="group" aria-label="Görünüm ve ses">
            {ayarDugmeleri}
          </div>

          <div className="profil-menusu" ref={profilRef}>
            <button
              type="button"
              className="profil-dugmesi"
              aria-expanded={profilAcik}
              aria-haspopup="true"
              onClick={() => setProfilAcik((x) => !x)}
            >
              <span className="avatar avatar--kucuk avatar--cizimli">
                <Avatar id={BEN} ad={ben?.ad ?? "?"} boyut={40} />
                <span className={`durum-noktasi durum-noktasi--${baglanti}`} />
              </span>
              <AsagiIkon />
              <span className="gorunmez">Profil menüsü</span>
            </button>
            {profilAcik && (
              <div className="acilir">
                <p className="acilir__ad">{ben?.ad ?? "Öğrenci"}</p>
                {ekMenu}
              </div>
            )}
          </div>

          <div className="mobil-araclar">
            <button
              type="button"
              className="yuvarlak-dugme"
              aria-pressed={sesKapali}
              aria-label={sesKapali ? "Sesi aç" : "Sesi kapat"}
              onClick={() => setSesKapali((x) => !x)}
            >
              <SesIkon kapali={sesKapali} />
            </button>
            <button
              type="button"
              className="yuvarlak-dugme"
              aria-expanded={menuAcik}
              aria-label="Menü"
              onClick={() => setMenuAcik((x) => !x)}
            >
              {menuAcik ? <KapatIkon /> : <MenuIkon />}
            </button>
          </div>
        </div>
      </header>

      {menuAcik && (
        <div className="mobil-menu" role="dialog" aria-label="Menü">
          <button type="button" className="menu-ogesi" onClick={() => git("etkinlikler")}>
            Etkinlikler
          </button>
          {ekMenu}
          <div className="mobil-menu__ayarlar">{ayarDugmeleri}</div>
        </div>
      )}

      {bildirim && (
        <p className="bildirim" role="status">
          {bildirim}
        </p>
      )}

      <main id="ana-icerik" className={`icerik icerik--${sayfa}`}>
        {baglanti === "kopuk" && (
          <p className="bilgi-karti bilgi-karti--uyari" role="alert">
            Sunucuya ulaşılamıyor. Backend klasöründe <code>uvicorn main:app --reload</code> komutunu çalıştırın; sayfa
            kendiliğinden bağlanır.
          </p>
        )}
        {baglanti === "eski" && (
          <p className="bilgi-karti bilgi-karti--uyari" role="alert">
            8000 portunda KöprüAçık'ın eski backend'i çalışıyor; yeni özellikler bu yüzden görünmüyor. Çalışan uvicorn
            penceresinde Ctrl + C yapın, ardından backend klasöründe <code>git pull</code> ve{" "}
            <code>uvicorn main:app --reload</code> komutlarını çalıştırın.
          </p>
        )}
        {baglanti === "bagli" && sinifHatasi && !sinif && (
          <p className="bilgi-karti bilgi-karti--uyari" role="alert">
            Sunucu açık ama sınıf verisi alınamadı: {sinifHatasi}. uvicorn penceresindeki hata satırını kontrol edin.
          </p>
        )}

        {sayfa === "kesfet" && <HomePage sinif={sinif} git={git} sade={sade} setSade={setSade} setHareketsiz={setHareketsiz} />}
        {sinif ? (
          <>
            {sayfa === "oyna" && <BirlikteOynaSayfasi sinif={sinif} sifirlamaSayaci={sifirlamaSayaci} />}
            {sayfa === "hazirlik" && <HazirlikSayfasi key={sifirlamaSayaci} />}
            {sayfa === "etkinlikler" && <ActivitiesPage sinif={sinif} git={git} />}
            {sayfa === "arkadaslar" && <FriendsPage sinif={sinif} git={git} />}
            {sayfa === "profil" && <ProfilePage git={git} ayarlar={ayarlar} onSifirla={sifirla} baglanti={baglantiYazisi} />}
            {sayfa === "ogretmen" && <TeacherPage sinif={sinif} />}
            {sayfa === "teshis" && <DiagnosePage onTamam={sinifGetir} />}
          </>
        ) : (
          sayfa !== "kesfet" && <p className="bilgi-karti">Sınıf yükleniyor. Sunucu açılınca kendiliğinden gelecek.</p>
        )}
      </main>

      <nav className="alt-menu" aria-label="Alt menü">
        {ALT_MENU.map(({ id, ad, ikon: I }) => (
          <a
            key={id}
            href={`#${id}`}
            className="alt-menu__oge"
            aria-current={sayfa === id ? "page" : undefined}
            onClick={(e) => {
              e.preventDefault();
              git(id);
            }}
          >
            <I />
            {ad}
          </a>
        ))}
      </nav>
    </>
  );
}

function depoOku(anahtar: string) {
  try {
    return window.localStorage.getItem(anahtar);
  } catch {
    return null;
  }
}

function depoYaz(anahtar: string, deger: string) {
  try {
    window.localStorage.setItem(anahtar, deger);
  } catch {
    /* tarayıcı depolamaya izin vermiyor; tercih yalnızca bu oturumda geçerli */
  }
}
