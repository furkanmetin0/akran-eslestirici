import { useState } from "react";
import { api, type SinifListesiOgesi } from "../api";
import { Avatar } from "../components/Avatar";
import { onaySesi } from "../ses";
import { KAPILAR, MESAJLAR, SINIF_KODU_ORNEK } from "./metinler";
import { ResimliSifre } from "./ResimliSifre";
import type { GirisSonucu } from "./GirisSayfasi";
import { sinifiBul, useResimHavuzu } from "./veri";

/**
 * Adım adım giriş: ekranda tek bir iş görünür. Animasyon yok; ses açıksa yalnızca onay sesi.
 * 1 Sınıf kodu → 2 Adını seç → 3 Resimli şifre. Her adımda "Geri" var.
 */
export function OzelGiris({ onGeri, onGiris }: { onGeri: () => void; onGiris: (s: GirisSonucu) => void }) {
  const [adim, setAdim] = useState<1 | 2 | 3>(1);
  const [kod, setKod] = useState("");
  const [liste, setListe] = useState<SinifListesiOgesi[]>([]);
  const [secili, setSecili] = useState<SinifListesiOgesi | null>(null);
  const [resimler, setResimler] = useState<string[]>([]);
  const [mesaj, setMesaj] = useState<string | null>(null);
  const [bekliyor, setBekliyor] = useState(false);
  const havuz = useResimHavuzu();

  const kodDevam = async (deger = kod) => {
    setMesaj(null);
    setBekliyor(true);
    const r = await sinifiBul(deger);
    setBekliyor(false);
    if ("hata" in r) return setMesaj(r.hata);
    setKod(deger);
    setListe(r.liste);
    setAdim(2);
  };

  const gir = async () => {
    if (!secili) return;
    setMesaj(null);
    setBekliyor(true);
    try {
      const y = await api.giris(kod, secili.id, resimler, "ozel");
      onaySesi();
      onGiris({ yanit: y });
    } catch (e) {
      setResimler([]);
      setMesaj(e instanceof Error ? e.message : MESAJLAR.sunucuYok);
    } finally {
      setBekliyor(false);
    }
  };

  const geri = () => {
    setMesaj(null);
    if (adim === 1) onGeri();
    else if (adim === 2) setAdim(1);
    else {
      setResimler([]);
      setAdim(2);
    }
  };

  return (
    <section className="giris-kutusu giris-kutusu--ozel" aria-labelledby="ozel-baslik">
      <p className="giris-adim">Adım {adim} / 3</p>
      <h1 id="ozel-baslik" className="gorunmez">
        {KAPILAR.ozel.ad}
      </h1>

      {adim === 1 && (
        <form
          className="giris-formu"
          onSubmit={(e) => {
            e.preventDefault();
            kodDevam();
          }}
        >
          <h2>Sınıf kodunu yaz</h2>
          <p>Öğretmenin kodu tahtaya yazar.</p>
          <label className="giris-alani">
            <span>Sınıf kodu</span>
            <input
              value={kod}
              onChange={(e) => setKod(e.target.value.toUpperCase())}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
            />
          </label>
          <button type="button" className="dugme dugme--sessiz dugme--buyuk" onClick={() => kodDevam(SINIF_KODU_ORNEK)}>
            {SINIF_KODU_ORNEK}
          </button>
          <div className="dugme-sirasi">
            <button type="button" className="dugme dugme--sessiz dugme--buyuk" onClick={geri}>
              Geri
            </button>
            <button type="submit" className="dugme dugme--ana dugme--buyuk" disabled={!kod.trim() || bekliyor}>
              Devam
            </button>
          </div>
        </form>
      )}

      {adim === 2 && (
        <div className="giris-formu">
          <h2>Adını seç</h2>
          <ul className="ad-kartlari" aria-label="Sınıf listesi">
            {liste.map((o) => (
              <li key={o.id}>
                <button
                  type="button"
                  className="ad-karti"
                  onClick={() => {
                    setSecili(o);
                    setResimler([]);
                    setAdim(3);
                  }}
                >
                  <Avatar id={o.id} ad={o.ad} boyut={72} />
                  <span>{o.ad}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="dugme-sirasi">
            <button type="button" className="dugme dugme--sessiz dugme--buyuk" onClick={geri}>
              Geri
            </button>
          </div>
        </div>
      )}

      {adim === 3 && secili && (
        <div className="giris-formu">
          <h2>Merhaba {secili.ad}</h2>
          <p>{MESAJLAR.sifreAciklama}</p>
          <ResimliSifre havuz={havuz} secilen={resimler} onDegis={setResimler} buyuk />
          <div className="dugme-sirasi">
            <button type="button" className="dugme dugme--sessiz dugme--buyuk" onClick={geri}>
              Geri
            </button>
            <button
              type="button"
              className="dugme dugme--ana dugme--buyuk"
              disabled={resimler.length < 3 || bekliyor}
              onClick={gir}
            >
              Giriş yap
            </button>
          </div>
        </div>
      )}

      {mesaj && (
        <p className="giris-mesaji" role="status">
          {mesaj}
        </p>
      )}
    </section>
  );
}
