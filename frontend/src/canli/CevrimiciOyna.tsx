import { useState } from "react";

/** Çevrimiçi oyna: "Oyuna hazırım", "Oyun kodu oluştur" ve "Koda katıl". */
export function CevrimiciOyna({
  kod,
  onHazirim,
  onKodOlustur,
  onKodaKatil,
}: {
  kod: string | null;
  onHazirim: () => void;
  onKodOlustur: () => void;
  onKodaKatil: (kod: string) => void;
}) {
  const [girilen, setGirilen] = useState("");
  return (
    <section className="canli-kart yuzey" aria-labelledby="cevrimici-baslik">
      <h2 id="cevrimici-baslik">Arkadaşınla oyna</h2>
      <p>Her öğrenci kendi cihazında oynar. Başlamadan önce kiminle ve hangi oyunu oynayacağını görürsün.</p>
      <div className="canli-secenekler">
        <div className="canli-secenek">
          <h3>Oyuna hazırım</h3>
          <p>Sana uygun bir arkadaş bulunca davet gelir.</p>
          <button type="button" className="dugme dugme--ana" onClick={onHazirim}>
            Oyuna hazırım
          </button>
        </div>
        <div className="canli-secenek">
          <h3>Oyun kodu oluştur</h3>
          {kod ? (
            <p>
              Kodun: <strong className="oyun-kodu">{kod}</strong>. Arkadaşın bu kodu girince davet gelir.
            </p>
          ) : (
            <p>4 haneli bir kod alırsın, arkadaşına söylersin.</p>
          )}
          <button type="button" className="dugme" onClick={onKodOlustur}>
            {kod ? "Yeni kod al" : "Kod oluştur"}
          </button>
        </div>
        <form
          className="canli-secenek"
          onSubmit={(e) => {
            e.preventDefault();
            if (girilen.trim()) onKodaKatil(girilen.trim());
          }}
        >
          <h3>Koda katıl</h3>
          <label className="giris-alani">
            <span>Oyun kodu</span>
            <input
              value={girilen}
              inputMode="numeric"
              maxLength={4}
              onChange={(e) => setGirilen(e.target.value.replace(/\D/g, ""))}
            />
          </label>
          <button type="submit" className="dugme" disabled={girilen.length !== 4}>
            Katıl
          </button>
        </form>
      </div>
    </section>
  );
}
