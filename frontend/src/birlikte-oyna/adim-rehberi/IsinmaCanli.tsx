import type { IsinmaCanli as Veri } from "../../types";

/** Adım 2 canlı verisi: oyunun ilerleyişi ve seçilen dünyadaki oyunlar. */
export function IsinmaCanli({ veri }: { veri: Veri }) {
  const o = veri.oturum;
  return (
    <div className="canli-izgara">
      <div className="canli-kart">
        <h4>Oyunun durumu</h4>
        {o ? (
          <>
            <p className="canli-kart__buyuk">{o.oyun}</p>
            <div className="ilerleme" aria-label={`${o.paylasilan_ipucu} / ${o.toplam_ipucu} ipucu paylaşıldı`}>
              <div className="ilerleme__dolu" style={{ width: `${(o.paylasilan_ipucu / o.toplam_ipucu) * 100}%` }} />
            </div>
            <dl className="tanim-listesi">
              <dt>Paylaşılan ipucu</dt>
              <dd>
                {o.paylasilan_ipucu} / {o.toplam_ipucu}
              </dd>
              <dt>Cevap denemesi</dt>
              <dd>{o.deneme}</dd>
              <dt>{o.bitti ? "Sonuç" : "Sıra"}</dt>
              <dd>{o.bitti ? "Doğru yer bulundu" : o.sira}</dd>
            </dl>
          </>
        ) : (
          <p>Oyun henüz başlamadı. İki öğrenci de "Hazırım, başlayalım" deyince açılır.</p>
        )}
      </div>
      <div className="canli-kart">
        <h4>{veri.tema} dünyasındaki oyunlar</h4>
        <ul className="kucuk-liste">
          {veri.oyunlar.map((g) => (
            <li key={g.id}>
              <strong>{g.ad.replace("Yarım harita: ", "")}</strong>: {g.hedef}
            </li>
          ))}
        </ul>
        <p className="kucuk-not">
          Tüm dünyalar:{" "}
          {Object.entries(veri.tum_dunyalar)
            .map(([d, n]) => `${d} (${n})`)
            .join(", ")}
        </p>
      </div>
    </div>
  );
}
