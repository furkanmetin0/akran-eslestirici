import { useState } from "react";
import { api } from "../api";
import type { GirisSonucu } from "./GirisSayfasi";
import { MESAJLAR, OGRETMEN_GIRISI } from "./metinler";

/** Öğretmen girişi: PIN (sunucuda OGRETMEN_PIN; demo değeri 1234). */
export function OgretmenGiris({ onGeri, onGiris }: { onGeri: () => void; onGiris: (s: GirisSonucu) => void }) {
  const [pin, setPin] = useState("");
  const [mesaj, setMesaj] = useState<string | null>(null);
  const [bekliyor, setBekliyor] = useState(false);

  const gir = async () => {
    setMesaj(null);
    setBekliyor(true);
    try {
      const y = await api.ogretmenGirisi(pin);
      onGiris({ ogretmenToken: y.token });
    } catch (e) {
      setPin("");
      setMesaj(e instanceof Error ? e.message : MESAJLAR.sunucuYok);
    } finally {
      setBekliyor(false);
    }
  };

  return (
    <section className="giris-kutusu giris-kutusu--dar" aria-labelledby="ogretmen-baslik">
      <h1 id="ogretmen-baslik">{OGRETMEN_GIRISI}</h1>
      <form
        className="giris-formu"
        onSubmit={(e) => {
          e.preventDefault();
          gir();
        }}
      >
        <label className="giris-alani">
          <span>PIN</span>
          <input
            type="password"
            inputMode="numeric"
            autoComplete="current-password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
          />
        </label>
        {mesaj && (
          <p className="giris-mesaji" role="status">
            {mesaj}
          </p>
        )}
        <div className="dugme-sirasi">
          <button type="button" className="dugme dugme--sessiz" onClick={onGeri}>
            Geri
          </button>
          <button type="submit" className="dugme dugme--ana" disabled={!pin || bekliyor}>
            Giriş yap
          </button>
        </div>
      </form>
    </section>
  );
}
