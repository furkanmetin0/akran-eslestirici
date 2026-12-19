import { useCallback } from "react";
import { api } from "../api";
import { usePolling } from "../usePolling";

/**
 * Adım 1'in ikinci yarısı: "Bugün ne olacak?" kartı.
 * Kiminle, hangi etkinlik, hangi adımlar, kaç dakika: plan backend'de hazırlanır
 * (/api/play/plan). Belirsizliği azaltır; sürpriz yok.
 */
export function BugunPlani({
  ben,
  es,
  hazirNotu,
  onBasla,
  onGeri,
  bekliyor,
}: {
  ben: string;
  es: string;
  hazirNotu?: string;
  onBasla: () => void;
  onGeri: () => void;
  bekliyor: boolean;
}) {
  const sorgu = usePolling(useCallback(() => api.plan(ben, es), [ben, es]), 5000, `${ben}-${es}`);
  const plan = sorgu.veri;

  if (!plan) {
    return <p className="adim-karti">{sorgu.hata ? `Plan alınamadı: ${sorgu.hata}` : "Plan hazırlanıyor"}</p>;
  }

  if (!plan.var) {
    return (
      <section className="adim-karti">
        <h3>Bugün ne olacak?</h3>
        <p>{plan.mesaj}</p>
        <button type="button" className="dugme dugme--sessiz" onClick={onGeri}>
          Tercihlerime dön
        </button>
      </section>
    );
  }

  return (
    <section className="adim-karti" aria-labelledby={`bugun-${ben}`}>
      {hazirNotu && <p className="hazir-notu">{hazirNotu}</p>}
      <h3 id={`bugun-${ben}`}>Bugün ne olacak?</h3>
      <p className="sure-bilgisi">
        {plan.baslik}, yaklaşık {plan.sure_dakika} dakika
      </p>
      <ol className="plan-listesi">
        {plan.adimlar.map((a) => (
          <li key={a}>{a}</li>
        ))}
      </ol>
      <p className="guvence">{plan.guvence}</p>
      <div className="dugme-sirasi">
        <button type="button" className="dugme dugme--ana" onClick={onBasla} disabled={bekliyor}>
          {bekliyor ? "Hazırlanıyor" : "Hazırım, başlayalım"}
        </button>
        <button type="button" className="dugme dugme--sessiz" onClick={onGeri}>
          Tercihlerime dön
        </button>
      </div>
    </section>
  );
}
