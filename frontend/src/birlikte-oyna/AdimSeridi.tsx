import type { AdimDurumu, Akis, AkisAdimId } from "../types";

const DURUM_YAZISI: Record<AdimDurumu, string> = {
  tamam: "Tamamlandı",
  aktif: "Şu an burada",
  sirada: "Sırada",
  atlandi: "Bu öğrenci için gerekmiyor",
};

/**
 * Birlikte Oyna'nın beş adımı. Hangi adımın aktif olduğunu backend hesaplar (/api/play/flow).
 * Her adım bir düğmedir: tıklanınca o adımın rehberi açılır, tekrar tıklanınca kapanır.
 */
export function AdimSeridi({
  akis,
  secili,
  onSec,
}: {
  akis: Akis | null;
  secili: AkisAdimId | null;
  onSec: (id: AkisAdimId | null) => void;
}) {
  if (!akis) return <p className="adim-seridi__yukleniyor">Akış yükleniyor</p>;
  const aktif = akis.adimlar.find((a) => a.id === akis.aktif);

  return (
    <div className="adim-seridi">
      <div className="demo-adimlari" role="tablist" aria-label="Birlikte Oyna adımları">
        {akis.adimlar.map((a, i) => (
          <button
            key={a.id}
            type="button"
            role="tab"
            id={`adim-sekme-${a.id}`}
            aria-selected={secili === a.id}
            aria-controls={secili === a.id ? "adim-rehberi" : undefined}
            className={`demo-adimlari__adim demo-adimlari__adim--${a.durum}${a.id === akis.aktif ? " demo-adimlari__adim--aktif" : ""}${secili === a.id ? " demo-adimlari__adim--secili" : ""}`}
            title={`${DURUM_YAZISI[a.durum]}. Rehberi açmak için tıkla.`}
            onClick={() => onSec(secili === a.id ? null : a.id)}
          >
            <span className="demo-adimlari__no" aria-hidden="true">
              {a.durum === "tamam" ? "✓" : i + 1}
            </span>
            {a.ad}
            <span className="gorunmez">: {DURUM_YAZISI[a.durum]}</span>
          </button>
        ))}
      </div>
      {aktif && !secili && (
        <p className="adim-seridi__aciklama" aria-live="polite">
          <strong>{aktif.ad}:</strong> {aktif.aciklama}{" "}
          <span className="adim-seridi__ipucu">Ayrıntı için bir adıma tıkla.</span>
        </p>
      )}
    </div>
  );
}
