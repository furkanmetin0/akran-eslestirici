import { useCallback, useEffect, useState } from "react";
import { api } from "./api";
import { Background } from "./components/Background";
import { DemoPage } from "./pages/DemoPage";
import { DiagnosePage } from "./pages/DiagnosePage";
import { TeacherPage } from "./pages/TeacherPage";
import type { Sinif } from "./types";
import { usePolling } from "./usePolling";

type Sekme = "demo" | "ogretmen" | "teshis";

const SEKMELER: { id: Sekme; ad: string }[] = [
  { id: "demo", ad: "Öğrenci ekranları" },
  { id: "ogretmen", ad: "Öğretmen paneli" },
  { id: "teshis", ad: "Kısa teşhis" },
];

function sekmeOku(): Sekme {
  const h = window.location.hash.replace("#", "");
  return h === "ogretmen" || h === "teshis" ? h : "demo";
}

export default function App() {
  const [sekme, setSekme] = useState<Sekme>(sekmeOku);
  const [sade, setSade] = useState(() => localStorageOku("kopruacik-sade") === "1");
  const [sinif, setSinif] = useState<Sinif | null>(null);
  const [sifirlamaSayaci, setSifirlamaSayaci] = useState(0);
  const [bildirim, setBildirim] = useState<string | null>(null);
  const saglik = usePolling(api.saglik, 5000);

  const [sinifHatasi, setSinifHatasi] = useState(false);
  const sinifGetir = useCallback(
    () =>
      api
        .sinif()
        .then((s) => {
          setSinif(s);
          setSinifHatasi(false);
        })
        .catch(() => setSinifHatasi(true)),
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
    const dinle = () => setSekme(sekmeOku());
    window.addEventListener("hashchange", dinle);
    return () => window.removeEventListener("hashchange", dinle);
  }, []);

  useEffect(() => {
    localStorageYaz("kopruacik-sade", sade ? "1" : "0");
    document.documentElement.classList.toggle("sade", sade);
  }, [sade]);

  useEffect(() => {
    if (!bildirim) return;
    const z = window.setTimeout(() => setBildirim(null), 3000);
    return () => window.clearTimeout(z);
  }, [bildirim]);

  const sekmeSec = (s: Sekme) => {
    window.location.hash = s;
    setSekme(s);
  };

  const sifirla = async () => {
    try {
      await api.sifirla();
      setSifirlamaSayaci((n) => n + 1);
      setBildirim("Demo başa alındı.");
    } catch {
      setBildirim("Sıfırlanamadı: sunucuya ulaşılamıyor.");
    }
  };

  const baglanti = saglik.veri ? "bagli" : saglik.hata ? "kopuk" : "bekleniyor";

  return (
    <>
      <Background sade={sade} />
      <div className="kabuk">
        <header className="ust-cubuk">
          <a className="marka" href="#demo" onClick={() => sekmeSec("demo")}>
            <svg className="marka__isaret" viewBox="0 0 48 28" aria-hidden="true">
              <path d="M3 24 Q24 -6 45 24" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
              <path d="M3 24 H45" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
              <path d="M14 24 V14 M24 24 V9 M34 24 V14" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
            <span className="marka__ad">KöprüAçık</span>
          </a>

          <nav className="sekmeler" role="tablist" aria-label="Görünümler">
            {SEKMELER.map((s) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={sekme === s.id}
                className="sekme"
                onClick={() => sekmeSec(s.id)}
              >
                {s.ad}
              </button>
            ))}
          </nav>

          <div className="ust-cubuk__araclar">
            <span className={`baglanti baglanti--${baglanti}`} title="Sunucu bağlantısı">
              {baglanti === "bagli"
                ? saglik.veri?.llm
                  ? "Yapay zekâ bağlı"
                  : "Hazır kartlarla çalışıyor"
                : baglanti === "kopuk"
                  ? "Sunucu kapalı"
                  : "Bağlanıyor"}
            </span>
            <button type="button" className="dugme dugme--sessiz dugme--kucuk" aria-pressed={sade} onClick={() => setSade((x) => !x)}>
              Sade görünüm
            </button>
            <button type="button" className="dugme dugme--kucuk" onClick={sifirla}>
              Demoyu baştan al
            </button>
          </div>
        </header>

        {bildirim && (
          <p className="bildirim" role="status">
            {bildirim}
          </p>
        )}

        <main className="icerik">
          {(baglanti === "kopuk" || (sinifHatasi && !sinif)) && (
            <p className="bilgi-karti bilgi-karti--uyari" role="alert">
              Sunucuya ulaşılamıyor. Backend klasöründe <code>uvicorn main:app --reload</code> komutunu çalıştırıp
              sayfayı yenileyin.
            </p>
          )}
          {!sinif ? (
            <p className="bilgi-karti">Sınıf yükleniyor. Sunucu açılınca kendiliğinden gelecek.</p>
          ) : (
            <>
              {sekme === "demo" && <DemoPage sinif={sinif} sifirlamaSayaci={sifirlamaSayaci} />}
              {sekme === "ogretmen" && <TeacherPage sinif={sinif} />}
              {sekme === "teshis" && <DiagnosePage onTamam={sinifGetir} />}
            </>
          )}
        </main>
      </div>
    </>
  );
}

function localStorageOku(anahtar: string) {
  try {
    return window.localStorage.getItem(anahtar);
  } catch {
    return null;
  }
}

function localStorageYaz(anahtar: string, deger: string) {
  try {
    window.localStorage.setItem(anahtar, deger);
  } catch {
    /* tarayıcı depolamaya izin vermiyor; tercih yalnızca bu oturumda geçerli */
  }
}
