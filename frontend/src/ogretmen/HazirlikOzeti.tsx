import type { HazirlikSayilari } from "../types";

const GUN = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long" });

/**
 * Öğrenci kartındaki "Hazırlık" bölümü: yalnızca sayılar ve son tarih.
 * Öğrencinin Hazırlık köşesinde yazdıkları saklanmaz ve burada görünmez.
 */
export function HazirlikOzeti({ h }: { h: HazirlikSayilari }) {
  return (
    <div className="kart-bolumu">
      <h3>Hazırlık köşesi</h3>
      <dl className="sayi-izgarasi">
        <div>
          <dt>Uygulama turu</dt>
          <dd>{h.tur_tamam ? "Tamamlandı" : "Henüz değil"}</dd>
        </div>
        <div>
          <dt>Isınma provası</dt>
          <dd>{h.isinma}</dd>
        </div>
        <div>
          <dt>Sohbet kalıbı</dt>
          <dd>{h.kalip}</dd>
        </div>
        <div>
          <dt>Anlatma provası</dt>
          <dd>{h.anlatma}</dd>
        </div>
      </dl>
      <p className="kucuk-not">
        {h.son ? `Son alıştırma: ${GUN.format(new Date(h.son))}. ` : "Henüz alıştırma yok. "}
        Öğrencinin yazdıkları saklanmaz ve burada görünmez.
      </p>
    </div>
  );
}
