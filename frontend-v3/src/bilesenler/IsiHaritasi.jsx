import { Avatar, SkorCipi } from './Ortak'

// Öğrenci × mikro adım tablosu. Anlam renkle birlikte simge ve yazıyla verilir.
export default function IsiHaritasi({ ogrenciler, adimlar = ['M1', 'M2', 'M3', 'M4'], adimAdlari = {} }) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="isi-tablo">
        <thead>
          <tr>
            <th scope="col">Öğrenci</th>
            {adimlar.map((m) => <th key={m} scope="col" title={adimAdlari[m]}>{m}</th>)}
          </tr>
        </thead>
        <tbody>
          {ogrenciler.map((o) => (
            <tr key={o.id}>
              <th scope="row" style={{ fontWeight: 'inherit' }}>
                <span className="ogrenci-hucre">
                  <Avatar ad={o.ad} boyut={36} />
                  {o.ad}
                  {o.asama !== null && o.asama !== undefined && (
                    <span className="etiket" style={{ background: 'var(--lavanta-zemin)', fontSize: 12, padding: '2px 8px' }}>Aşama {o.asama}</span>
                  )}
                </span>
              </th>
              {adimlar.map((m) => <td key={m}><SkorCipi skor={o.skorlar[m]} /></td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
