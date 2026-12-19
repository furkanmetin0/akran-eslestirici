import { useCallback } from "react";
import { api } from "../api";
import { Avatar } from "../components/Avatar";
import type { Davet } from "../types";
import { usePolling } from "../usePolling";

/**
 * Davet: kiminle, hangi oyun, kaç adım. Önce görülür, iki taraf da "Başlayalım" deyince başlar.
 * "Şimdi değil" cezasızdır. Bugünkü plan kartından kısa bilgi de burada.
 */
export function DavetKarti({
  davet,
  ben,
  onYanit,
}: {
  davet: Davet;
  ben: string;
  onYanit: (kabul: boolean) => void;
}) {
  const es = davet.arkadas;
  const plan = usePolling(useCallback(() => api.plan(ben, es.id), [ben, es.id]), 15000, es.id);
  const p = plan.veri;
  return (
    <section className="canli-kart davet-karti yuzey" aria-labelledby="davet-baslik">
      <div className="davet-karti__ust">
        <Avatar id={es.id} ad={es.ad} boyut={64} />
        <div>
          <p className="ust-etiket">{davet.kaynak === "ogretmen" ? "Öğretmeninin önerisi" : "Yeni bir oyun"}</p>
          <h2 id="davet-baslik">{es.ad} ile oynamak ister misin?</h2>
        </div>
      </div>
      <dl className="davet-karti__bilgi">
        <div>
          <dt>Oyun</dt>
          <dd>{davet.oyun}</dd>
        </div>
        <div>
          <dt>Kaç adım</dt>
          <dd>{davet.adim_sayisi} adım sürecek</dd>
        </div>
      </dl>
      <ol className="davet-karti__adimlar">
        {davet.adimlar.map((a) => (
          <li key={a}>{a}</li>
        ))}
      </ol>
      {p?.var && (
        <div className="davet-karti__plan">
          <h3>Bugün ne olacak?</h3>
          <p>
            {p.baslik}, yaklaşık {p.sure_dakika} dakika. {p.guvence}
          </p>
          {p.yeni_arkadas && <p>{p.yeni_arkadas.tanit}</p>}
        </div>
      )}
      {davet.ben_onayladim ? (
        <p className="davet-karti__not" aria-live="polite">
          {davet.arkadas_onayladi ? "İkiniz de hazırsınız." : `${es.ad} da "Başlayalım" deyince başlar.`}
        </p>
      ) : (
        davet.arkadas_onayladi && <p className="davet-karti__not">{es.ad} hazır.</p>
      )}
      <div className="dugme-sirasi">
        {!davet.ben_onayladim && (
          <button type="button" className="dugme dugme--ana dugme--buyuk" onClick={() => onYanit(true)}>
            Başlayalım
          </button>
        )}
        <button type="button" className="dugme dugme--sessiz dugme--buyuk" onClick={() => onYanit(false)}>
          Şimdi değil
        </button>
      </div>
    </section>
  );
}
