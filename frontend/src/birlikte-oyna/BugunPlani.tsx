import { useCallback, useState } from "react";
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
  hazirlikOner,
  onBasla,
  onGeri,
  bekliyor,
}: {
  ben: string;
  es: string;
  hazirNotu?: string;
  /** Kademeli programda Aşama 0-1: Hazırlık köşesine isteğe bağlı bağlantı gösterilir. */
  hazirlikOner?: boolean;
  onBasla: () => void;
  onGeri: () => void;
  bekliyor: boolean;
}) {
  const sorgu = usePolling(useCallback(() => api.plan(ben, es), [ben, es]), 5000, `${ben}-${es}`);
  const plan = sorgu.veri;
  const [rolBekliyor, setRolBekliyor] = useState(false);

  // Anlatıcılık bir davettir: iki yönlü eşleşmede öğrenci bu tur önce dinlemeyi seçebilir.
  const rolDegistir = async (dinlemek: boolean) => {
    setRolBekliyor(true);
    try {
      await api.rolTercihi(ben, dinlemek);
      await sorgu.yenile();
    } finally {
      setRolBekliyor(false);
    }
  };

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
      {plan.rol_daveti && (
        <div className={`rol-daveti rol-daveti--${plan.rol_daveti.durum}`}>
          <p>{plan.rol_daveti.metin}</p>
          {plan.rol_daveti.durum === "davet" && (
            <button type="button" className="dugme dugme--kucuk dugme--sessiz" disabled={rolBekliyor} onClick={() => rolDegistir(true)}>
              Bu tur önce dinlemek istiyorum
            </button>
          )}
          {plan.rol_daveti.durum === "dinleyecek" && (
            <button type="button" className="dugme dugme--kucuk dugme--sessiz" disabled={rolBekliyor} onClick={() => rolDegistir(false)}>
              Anlatıcı olmak istiyorum
            </button>
          )}
        </div>
      )}
      <details className="akran-hazirlik">
        <summary>{plan.akran_hazirlik.baslik}: oturumdan önce herkes için</summary>
        <ul>
          {plan.akran_hazirlik.maddeler.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      </details>
      <p className="guvence">{plan.guvence}</p>
      {hazirlikOner && (
        <p className="hazirlik-baglantisi">
          İstersen önce <a href="#hazirlik">Hazırlık köşesinde</a> prova arkadaşıyla deneyebilirsin.
        </p>
      )}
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
