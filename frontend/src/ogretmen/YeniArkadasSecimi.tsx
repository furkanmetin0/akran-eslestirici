import { Avatar } from "../components/Avatar";
import type { YeniArkadasAdayi } from "../types";

/**
 * Aşama 2 → 3 önerisinde öğretmenin "ilk yeni arkadaş" seçimi.
 * Adaylar açık bir kuraldan gelir (tanıdık grubun dışında, eşleştirme skoru pozitif).
 * Seçim isteğe bağlıdır; seçilmezse öğrenci sınıfın olağan eşleştirmesine katılır.
 */
export function YeniArkadasSecimi({
  adaylar,
  secili,
  onSec,
  grup,
}: {
  adaylar: YeniArkadasAdayi[];
  secili: string | null;
  onSec: (id: string | null) => void;
  grup: string;
}) {
  if (adaylar.length === 0) {
    return <p className="aciklama-metni">Uygun yeni arkadaş adayı yok; öğrenci sınıfın olağan eşleştirmesine katılır.</p>;
  }
  return (
    <fieldset className="yeni-arkadas">
      <legend>İlk yeni arkadaş (isteğe bağlı)</legend>
      {adaylar.map((a, i) => (
        <label key={a.id} className="yeni-arkadas__aday">
          <input type="radio" name={`yeni-arkadas-${grup}`} checked={secili === a.id} onChange={() => onSec(a.id)} />
          <Avatar id={a.id} ad={a.ad} boyut={44} />
          <span>
            <b>{a.ad}</b>
            {i === 0 && <span className="yeni-arkadas__rozet">Önerilen</span>}
            <span className="yeni-arkadas__neden">{a.neden}</span>
          </span>
        </label>
      ))}
      <label className="yeni-arkadas__aday yeni-arkadas__aday--yok">
        <input type="radio" name={`yeni-arkadas-${grup}`} checked={secili === null} onChange={() => onSec(null)} />
        <span>Seçmeden onayla: olağan eşleştirme</span>
      </label>
      <p className="aciklama-metni">Tanıdık arkadaşlara dönüş her zaman açık kalır.</p>
    </fieldset>
  );
}
