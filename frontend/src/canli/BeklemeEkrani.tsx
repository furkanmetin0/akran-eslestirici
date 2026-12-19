import type { Sayfa } from "../sabitler";

/** Sakin bekleme: sayaç yok, "Şimdi değil" her zaman görünür. */
export function BeklemeEkrani({
  metin,
  onCik,
  git,
}: {
  metin: string | null;
  onCik: () => void;
  git: (s: Sayfa) => void;
}) {
  return (
    <section className="canli-kart yuzey" aria-live="polite" aria-labelledby="bekleme-baslik">
      <h2 id="bekleme-baslik">Arkadaş bakıyoruz</h2>
      <p>{metin ?? "Sana uygun bir arkadaş bakıyoruz. İstediğin zaman çıkabilirsin."}</p>
      <div className="dugme-sirasi">
        <button type="button" className="dugme dugme--ana" onClick={onCik}>
          Şimdi değil
        </button>
        <button type="button" className="dugme dugme--sessiz" onClick={() => git("hazirlik")}>
          Beklerken Hazırlık köşesine git
        </button>
      </div>
    </section>
  );
}
