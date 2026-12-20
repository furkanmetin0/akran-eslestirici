import type { OgrenciKarti } from "../types";

const TARIH = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short" });

/** İkili geçmişi: hangi arkadaşla, hangi etkinlik, hangi rol, sonuç. En yeni oturum başta. */
export function IkiliGecmisi({ kart }: { kart: OgrenciKarti }) {
  if (kart.ikili_gecmisi.length === 0) {
    return (
      <div className="kart-bolumu">
        <h3>İkili geçmişi</h3>
        <p>Henüz tamamlanmış ortak oturum yok.</p>
      </div>
    );
  }
  return (
    <div className="kart-bolumu">
      <h3>İkili geçmişi</h3>
      <div className="tablo-kaydirma">
        <table className="ikili-tablosu">
          <caption className="gorunmez">{kart.ad} adlı öğrencinin ortak oturumları</caption>
          <thead>
            <tr>
              <th scope="col">Tarih</th>
              <th scope="col">Arkadaşı</th>
              <th scope="col">Etkinlik</th>
              <th scope="col">Rolü</th>
              <th scope="col">Sonuç</th>
              <th scope="col">Mola</th>
            </tr>
          </thead>
          <tbody>
            {kart.ikili_gecmisi.map((x) => (
              <tr key={x.id}>
                <td>{TARIH.format(new Date(x.tarih))}</td>
                <th scope="row">{x.es_ad}</th>
                <td>
                  {x.tip_adi}
                  {x.adim_adi && <span className="ikili-tablosu__alt">{x.adim_adi}</span>}
                </td>
                <td>{x.rol}</td>
                <td>
                  {x.basarili ? (
                    <span className="sonuc-rozeti sonuc-rozeti--tamam">Tamamlandı</span>
                  ) : x.erken_ayrilma ? (
                    <span className="sonuc-rozeti">Bugünlük bitirdi</span>
                  ) : x.es_ayrildi ? (
                    <span className="sonuc-rozeti">Arkadaşı bitirdi</span>
                  ) : (
                    <span className="sonuc-rozeti">Tamamlanmadı</span>
                  )}
                </td>
                <td>{x.mola}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
