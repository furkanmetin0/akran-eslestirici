import type { OgretmenKarariCanli as Veri } from "../../types";

const SAAT = new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit" });

/** Adım 3 canlı verisi: öneri koşulları tek tek ve verilmiş kararların geçmişi. */
export function OgretmenKarariCanli({ veri }: { veri: Veri }) {
  return (
    <div className="canli-izgara">
      <div className="canli-kart">
        <h4>Aşama geçişi koşulları</h4>
        <ul className="kosul-listesi">
          {veri.kosullar.map((k) => (
            <li key={k.ad} className={k.tamam ? "kosul kosul--tamam" : "kosul"}>
              <span className="kosul__isaret" aria-hidden="true">
                {k.tamam ? "✓" : "•"}
              </span>
              <span className="kosul__ad">{k.ad}</span>
              <span className="kosul__deger">{k.deger}</span>
              <span className="gorunmez">{k.tamam ? "sağlandı" : "henüz sağlanmadı"}</span>
            </li>
          ))}
        </ul>
        <p className="kucuk-not">
          {veri.kosullar.every((k) => k.tamam)
            ? "Tüm koşullar sağlandı: öneri öğretmenin onayını bekliyor."
            : "Koşulların hepsi sağlanınca öneri öğretmen paneline düşer."}
        </p>
      </div>
      <div className="canli-kart">
        <h4>Karar geçmişi</h4>
        {veri.gecmis.length ? (
          <ol className="kucuk-liste">
            {veri.gecmis.map((k) => (
              <li key={k.no} className={k.geri_alindi ? "geri-alindi" : undefined}>
                {SAAT.format(new Date(k.zaman))}: {k.karar === "uygula" ? "Uygulandı" : "Bekletildi"}
                {k.etki && ` (Aşama ${k.etki.eski_asama} → ${k.etki.yeni_asama})`}
                {k.gerekce && `. Not: ${k.gerekce}`}
                {k.geri_alindi && " (geri alındı)"}
              </li>
            ))}
          </ol>
        ) : (
          <p>Henüz karar verilmedi.</p>
        )}
      </div>
    </div>
  );
}
