import type { AdimDurumu, Akis } from "../types";

const DURUM_YAZISI: Record<AdimDurumu, string> = {
  tamam: "Tamamlandı",
  aktif: "Şu an burada",
  sirada: "Sırada",
  atlandi: "Bu öğrenci için gerekmiyor",
};

/** Birlikte Oyna'nın beş adımı. Hangi adımın aktif olduğunu backend hesaplar (/api/play/flow). */
export function AdimSeridi({ akis }: { akis: Akis | null }) {
  if (!akis) return <p className="adim-seridi__yukleniyor">Akış yükleniyor</p>;
  const aktif = akis.adimlar.find((a) => a.id === akis.aktif);

  return (
    <div className="adim-seridi">
      <ol className="demo-adimlari" aria-label="Birlikte Oyna adımları">
        {akis.adimlar.map((a, i) => (
          <li
            key={a.id}
            className={`demo-adimlari__adim demo-adimlari__adim--${a.durum}${a.id === akis.aktif ? " demo-adimlari__adim--aktif" : ""}`}
            aria-current={a.id === akis.aktif ? "step" : undefined}
            title={DURUM_YAZISI[a.durum]}
          >
            <span className="demo-adimlari__no" aria-hidden="true">
              {a.durum === "tamam" ? "✓" : i + 1}
            </span>
            {a.ad}
            <span className="gorunmez">: {DURUM_YAZISI[a.durum]}</span>
          </li>
        ))}
      </ol>
      {aktif && (
        <p className="adim-seridi__aciklama" aria-live="polite">
          <strong>{aktif.ad}:</strong> {aktif.aciklama}
        </p>
      )}
    </div>
  );
}
