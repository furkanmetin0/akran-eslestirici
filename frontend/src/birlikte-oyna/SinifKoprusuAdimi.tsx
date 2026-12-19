import { api } from "../api";
import { SinifKoprusu } from "../components/Visuals";
import { usePolling } from "../usePolling";

/**
 * Adım 5: Sınıf köprüsü.
 * Her başarılı uzman istasyonu bir taş ekler. Sıralama ya da puan tablosu yoktur:
 * köprü sınıfın ortak hedefidir.
 */
export function SinifKoprusuAdimi({ yeniTasVurgusu = false }: { yeniTasVurgusu?: boolean }) {
  const sorgu = usePolling(api.kopru, 2000);
  const k = sorgu.veri;
  if (!k) return null;

  return (
    <section className={`kopru-adimi${k.tamamlandi ? " kopru-adimi--tamam" : ""}`} aria-labelledby="kopru-adimi-baslik">
      <div className="kopru-adimi__ust">
        <h2 id="kopru-adimi-baslik">Sınıf köprüsü</h2>
        <p className="kopru-adimi__sayi">
          {k.tas} / {k.hedef} taş
        </p>
      </div>
      <p className="kopru-adimi__mesaj" aria-live="polite">
        {k.mesaj}
      </p>
      <SinifKoprusu tas={k.tas} hedef={k.hedef} />

      <h3 className="kopru-adimi__alt-baslik">Son taşlar</h3>
      <ol className="tas-listesi">
        {k.taslar.slice(0, 4).map((t, i) => (
          <li key={t.no} className={yeniTasVurgusu && i === 0 ? "tas-listesi__oge tas-listesi__oge--yeni" : "tas-listesi__oge"}>
            <span className="tas-listesi__no">{t.no}</span>
            <span>
              <strong>
                {t.anlatan_ad} anlattı, {t.ogrenen_ad} öğrendi
              </strong>
              <span className="tas-listesi__adim">{t.adim_adi}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="kopru-adimi__not">
        Bu köprüye sınıftan {k.katki_veren_ogrenci} öğrenci katkı verdi.
        {!k.tamamlandi && ` Tamamlanmasına ${k.kalan} taş kaldı.`}
      </p>
    </section>
  );
}
