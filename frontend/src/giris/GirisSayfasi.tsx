import { useState } from "react";
import { api, type GirisYaniti } from "../api";
import { Logo } from "../components/Illustrations";
import { DEMO_GIRISI, demoAcik, KAPILAR, OGRETMEN_GIRISI, SINIF_KODU_ORNEK } from "./metinler";
import { OgrenciGiris } from "./OgrenciGiris";
import { OgretmenGiris } from "./OgretmenGiris";
import { OzelGiris } from "./OzelGiris";

export type GirisSonucu = { yanit: GirisYaniti } | { ogretmenToken: string };

type Ekran = "secim" | "ozel" | "ogrenci" | "ogretmen";

/**
 * Açılış ekranı: iki eşit kapı kartı ve altta küçük bir öğretmen bağlantısı.
 * Öğrenci listesi iki kapıda da aynıdır; kapı yalnızca arayüzün görünümünü seçer.
 */
export function GirisSayfasi({ onGiris }: { onGiris: (s: GirisSonucu) => void }) {
  const [ekran, setEkran] = useState<Ekran>("secim");
  const [demoHata, setDemoHata] = useState<string | null>(null);
  const geri = () => setEkran("secim");

  const demoGir = async () => {
    setDemoHata(null);
    try {
      const y = await api.giris(SINIF_KODU_ORNEK, DEMO_GIRISI.ogrenciId, DEMO_GIRISI.resimler, "ozel");
      onGiris({ yanit: y });
    } catch (e) {
      setDemoHata(e instanceof Error ? e.message : "Giriş yapılamadı");
    }
  };

  return (
    <div className={`giris${ekran === "ozel" ? " giris--ozel" : ""}`}>
      <header className="giris__ust">
        <Logo />
        <span className="marka__ad">KöprüAçık</span>
      </header>

      <main id="ana-icerik" className="giris__icerik">
        {ekran === "secim" && (
          <>
            <h1 className="giris__baslik">Hoş geldin</h1>
            <div className="kapilar">
              {(["ozel", "ogrenci"] as const).map((k) => (
                <button key={k} type="button" className="kapi-karti" onClick={() => setEkran(k)}>
                  <span className="kapi-karti__ad">{KAPILAR[k].ad}</span>
                  <span className="kapi-karti__aciklama">{KAPILAR[k].aciklama}</span>
                </button>
              ))}
            </div>
            <button type="button" className="baglanti-dugmesi" onClick={() => setEkran("ogretmen")}>
              {OGRETMEN_GIRISI}
            </button>
            {demoAcik() && (
              <div className="giris__demo">
                <button type="button" className="dugme dugme--kucuk dugme--sessiz" onClick={demoGir}>
                  Demo: Deniz olarak gir
                </button>
                {demoHata && <p className="giris-mesaji">{demoHata}</p>}
              </div>
            )}
          </>
        )}
        {ekran === "ozel" && <OzelGiris onGeri={geri} onGiris={onGiris} />}
        {ekran === "ogrenci" && <OgrenciGiris onGeri={geri} onGiris={onGiris} />}
        {ekran === "ogretmen" && <OgretmenGiris onGeri={geri} onGiris={onGiris} />}
      </main>
    </div>
  );
}
