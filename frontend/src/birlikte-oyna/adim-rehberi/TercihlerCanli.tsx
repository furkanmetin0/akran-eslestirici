import type { TercihlerCanli as Veri } from "../../types";

/** Adım 1 canlı verisi: iki öğrencinin tercihleri, etkileri ve bugünkü plan. */
export function TercihlerCanli({ veri }: { veri: Veri }) {
  return (
    <>
      <div className="canli-izgara">
        {veri.ogrenciler.map((o) => (
          <div key={o.id} className="canli-kart">
            <h4>{o.ad}</h4>
            <dl className="tanim-listesi">
              <dt>Görünüm</dt>
              <dd>{o.tercih.sade_mod ? "Sade" : "Renkli"}</dd>
              <dt>Konuşma</dt>
              <dd>{o.tercih.iletisim}</dd>
              <dt>Dünya</dt>
              <dd>{o.tercih.ilgi_alani}</dd>
            </dl>
            <ul className="kucuk-liste">
              {o.etkiler.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {veri.plan?.var && (
        <div className="canli-kart canli-kart--vurgu">
          <h4>
            Bugünkü plan: {veri.plan.baslik}, yaklaşık {veri.plan.sure_dakika} dakika
          </h4>
          <ol className="kucuk-liste">
            {veri.plan.adimlar.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ol>
        </div>
      )}
    </>
  );
}
