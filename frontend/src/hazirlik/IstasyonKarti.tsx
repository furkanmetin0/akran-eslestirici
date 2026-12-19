import type { HazirlikIstasyonu } from "../types";

const IKON: Record<HazirlikIstasyonu["id"], string> = {
  tur: "🧭",
  isinma: "🗺️",
  kaliplar: "💬",
  anlatma: "✏️",
};

/** Bir istasyonun kartı: ad, tek cümlelik açıklama, süre ve "Dene" düğmesi. Puan yok. */
export function IstasyonKarti({
  istasyon,
  no,
  onDene,
}: {
  istasyon: HazirlikIstasyonu;
  no: number;
  onDene: () => void;
}) {
  const denendi = istasyon.durum === "denendi";
  return (
    <li className={`istasyon-karti${denendi ? " istasyon-karti--denendi" : ""}`}>
      <span className="istasyon-karti__ikon" aria-hidden="true">
        {IKON[istasyon.id]}
      </span>
      <h3>
        {no}. {istasyon.ad}
      </h3>
      <p>{istasyon.aciklama}</p>
      <p className="istasyon-karti__alt">
        <span>Yaklaşık {istasyon.sure_dk} dakika</span>
        {denendi && <span className="istasyon-karti__isaret">✓ Denedin</span>}
      </p>
      <button type="button" className="dugme dugme--kucuk" onClick={onDene}>
        {denendi ? "Yeniden dene" : "Dene"}
        <span className="gorunmez">: {istasyon.ad}</span>
      </button>
    </li>
  );
}
