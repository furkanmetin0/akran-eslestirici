import { useState } from "react";
import { api, type SinifListesiOgesi } from "../api";
import { Avatar } from "../components/Avatar";
import { onaySesi } from "../ses";
import type { GirisSonucu } from "./GirisSayfasi";
import { KAPILAR, MESAJLAR } from "./metinler";
import { ResimliSifre } from "./ResimliSifre";
import { sinifiBul, useResimHavuzu } from "./veri";

/** Öğrenci girişi: sınıf kodu, ad ve resimli şifre tek ekranda. */
export function OgrenciGiris({ onGeri, onGiris }: { onGeri: () => void; onGiris: (s: GirisSonucu) => void }) {
  const [kod, setKod] = useState("");
  const [liste, setListe] = useState<SinifListesiOgesi[] | null>(null);
  const [secili, setSecili] = useState<string | null>(null);
  const [resimler, setResimler] = useState<string[]>([]);
  const [mesaj, setMesaj] = useState<string | null>(null);
  const [bekliyor, setBekliyor] = useState(false);
  const havuz = useResimHavuzu();

  const bul = async () => {
    setMesaj(null);
    const r = await sinifiBul(kod);
    if ("hata" in r) {
      setListe(null);
      return setMesaj(r.hata);
    }
    setListe(r.liste);
  };

  const gir = async () => {
    if (!secili) return;
    setMesaj(null);
    setBekliyor(true);
    try {
      const y = await api.giris(kod, secili, resimler, "ogrenci");
      onaySesi();
      onGiris({ yanit: y });
    } catch (e) {
      setResimler([]);
      setMesaj(e instanceof Error ? e.message : MESAJLAR.sunucuYok);
    } finally {
      setBekliyor(false);
    }
  };

  return (
    <section className="giris-kutusu" aria-labelledby="ogrenci-baslik">
      <h1 id="ogrenci-baslik">{KAPILAR.ogrenci.ad}</h1>
      <form
        className="giris-satiri"
        onSubmit={(e) => {
          e.preventDefault();
          bul();
        }}
      >
        <label className="giris-alani">
          <span>Sınıf kodu</span>
          <input
            value={kod}
            onChange={(e) => {
              setKod(e.target.value.toUpperCase());
              setListe(null);
              setSecili(null);
            }}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
          />
        </label>
        <button type="submit" className="dugme" disabled={!kod.trim()}>
          Sınıfı bul
        </button>
      </form>

      {liste && (
        <fieldset className="ad-secimi">
          <legend>Adın</legend>
          <div className="ad-secimi__liste">
            {liste.map((o) => (
              <label key={o.id} className={`ad-secimi__oge${secili === o.id ? " ad-secimi__oge--secili" : ""}`}>
                <input
                  type="radio"
                  name="ogrenci"
                  value={o.id}
                  checked={secili === o.id}
                  onChange={() => {
                    setSecili(o.id);
                    setResimler([]);
                  }}
                />
                <Avatar id={o.id} ad={o.ad} boyut={36} />
                {o.ad}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {liste && secili && (
        <div className="giris-formu">
          <p>{MESAJLAR.sifreAciklama}</p>
          <ResimliSifre havuz={havuz} secilen={resimler} onDegis={setResimler} />
        </div>
      )}

      {mesaj && (
        <p className="giris-mesaji" role="status">
          {mesaj}
        </p>
      )}

      <div className="dugme-sirasi">
        <button type="button" className="dugme dugme--sessiz" onClick={onGeri}>
          Geri
        </button>
        <button
          type="button"
          className="dugme dugme--ana"
          disabled={!secili || resimler.length < 3 || bekliyor}
          onClick={gir}
        >
          Giriş yap
        </button>
      </div>
    </section>
  );
}
