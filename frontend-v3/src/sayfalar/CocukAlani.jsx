import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, oturumaKatil } from '../api'
import { useAyarlar } from '../Ayarlar'
import Ikon from '../bilesenler/Ikon'
import { Avatar, Dugme, HataKutusu, Yukleniyor } from '../bilesenler/Ortak'
import { CocukUst } from '../bilesenler/Ust'
import { ADIM_ADLARI, skorDurumu, useOgrenci, useVeri } from '../yardimci'
import { DuyguKarti } from './OzelPanel'

const DUYGULAR = [['mutlu', 'Mutlu'], ['sakin', 'Sakin'], ['dusunceli', 'Düşünceli'], ['yorgun', 'Yorgun']]

// 02 Çocuk alanı (sade modda 02b düzeni: üstte tek görev, diğer sayfalar altta yazıyla)
export default function CocukAlani() {
  const { id } = useParams()
  const git = useNavigate()
  const { sadeMod } = useAyarlar()
  const ogr = useOgrenci(id)
  const bugun = useVeri(() => api.bugun(id), [id])
  const genel = useVeri(api.ogretmenOzeti)

  if (!ogr.veri) {
    return <Kabuk>{ogr.yukleniyor ? <Yukleniyor /> : <HataKutusu hata={ogr.hata} tekrar={ogr.yenile} />}</Kabuk>
  }
  const o = ogr.veri
  const b = bugun.veri
  const es = b?.es
  const ozel = o.kademeli_program?.aktif
  const panel = ozel ? `/ozel/${id}` : `/ogrenci/${id}`
  const isinmaSuresi = b?.sure_dk ?? 10
  const anlatilan = b?.odak?.adim

  const hazirim = async () => {
    if (!es) return git(panel)
    await api.hazirim(id, true).catch(() => {})
    try {
      const oid = await oturumaKatil(id, es.id)
      git(`/oturum/${oid}/${id}`)
    } catch {
      git(panel)
    }
  }

  const plan = [
    [b?.oturum_tipi === 'isinma' ? 'Isınma oyunu' : 'Uzman istasyonu', es ? `${es.ad} ile ${b?.oturum_tipi === 'isinma' ? 'Tren Haritası' : 'Kesir İstasyonu'}` : 'Arkadaşın seçilince yazar', `${isinmaSuresi} dk`],
    ...(b?.oturum_tipi === 'isinma'
      ? [['Uzman istasyonu', anlatilan ? `${b.odak.anlatan === id ? 'Sen anlatıyorsun' : 'Sen dinliyorsun'}: ${ADIM_ADLARI[anlatilan]}` : 'Anlat ya da dinle', '15 dk']]
      : []),
    ['Bitiş', 'Köprü taşını koy, oturum biter', null],
  ]

  const kopru = genel.veri?.sinif_koprusu
  const alanlar = [
    ['Oyunlar', 'Tren, Uzay ve Kesir haritaları.', 'oyun', '#C8EBD9', '/#oyunlar'],
    ['Köprü taşlarım', kopru ? `${kopru.tas} taş kondu, ${kopru.hedef - kopru.tas} taş kaldı.` : 'Sınıf köprüsü', 'yildiz', '#DCD3F5', panel],
    ['Karakterim', 'Çizimini ve rengini seç.', 'kisiler', '#FFE0CF', null],
    ['Hazır cümlelerim', 'Anlatırken kullanacağın kartlar.', 'balon', '#FFF1B8', panel],
  ]

  return (
    <Kabuk>
      <section className="kart" style={{ background: sadeMod ? '#fff' : 'var(--mavi-zemin)', border: 'none', flexDirection: sadeMod ? 'column' : 'row', flexWrap: 'wrap', gap: 32, padding: 36 }}>
        <div className="sutun" style={{ flex: 1.3, minWidth: 300, gap: 16 }}>
          {!sadeMod && <span className="etiket">Bugünkü planın hazır</span>}
          <div className="selam">
            {!sadeMod && <Avatar ad={o.ad} boyut={120} />}
            <div className="sutun" style={{ gap: 10 }}>
              <h1 style={{ fontSize: 48 }}>Merhaba {o.ad}{sadeMod ? '.' : '!'}</h1>
              <p>
                {es
                  ? `${sadeMod ? 'Şimdi' : 'Bugün'} ${es.ad} ile ${b.oturum_tipi === 'isinma' ? 'Tren Haritası' : 'Kesir İstasyonu'} oynayacaksın.${sadeMod ? ` Oyun ${isinmaSuresi} dakika sürer.` : ''}`
                  : 'Bugünkü planın öğretmenin eşleştirince burada görünecek.'}
              </p>
              <div className="satir" style={{ flexWrap: 'wrap' }}>
                <Dugme buyuk ikon="ok" onClick={hazirim}>Hazırım</Dugme>
                {es && <span className="satir soluk kucuk">{!sadeMod && <Avatar ad={es.ad} boyut={36} />}{es.ad} da hazır olunca başlar.</span>}
              </div>
            </div>
          </div>
        </div>
        <div className="kart" style={{ flex: 1, minWidth: 300, padding: 24 }}>
          <div className="kart-ust"><h2>Ne olacak?</h2>{!sadeMod && <span className="soluk kucuk">Önce haber veriyoruz</span>}</div>
          <ol className="zaman-cizelgesi">
            {plan.map(([baslik, metin, sure], i) => (
              <li key={baslik} className={i === 0 ? 'simdi' : ''}>
                <span className="asama-isaret" style={{ background: i === 0 ? 'var(--lavanta-koyu)' : 'var(--cizgi)', color: i === 0 ? '#fff' : 'var(--murekkep)' }}>{i + 1}</span>
                <div className="bosluk">
                  <b style={{ fontFamily: 'Nunito' }}>{baslik}{i === 0 ? (sadeMod ? ' (şimdi)' : ' · Şimdi') : ''}</b>
                  <div className="soluk kucuk">{metin}</div>
                </div>
                {sure && <span className="kucuk soluk">{sure}</span>}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {!sadeMod && (
        <section className="sutun" style={{ gap: 16 }}>
          <h2 style={{ fontSize: 30 }}>Benim alanım</h2>
          <div className="alan-kartlari">
            {alanlar.map(([ad, metin, ikon, renk, to]) => {
              const ic = (
                <>
                  <span className="ikon-kutu" style={{ background: '#fff' }}><Ikon ad={ikon} /></span>
                  <b>{ad}</b>
                  <span className="kucuk">{metin}</span>
                  {ad === 'Köprü taşlarım' && kopru && (
                    <div className="taslar" aria-hidden="true">
                      {Array.from({ length: kopru.hedef }, (_, i) => <span key={i} className={`tas ${i < kopru.tas ? 'dolu' : ''}`} />)}
                    </div>
                  )}
                </>
              )
              return to
                ? <Link key={ad} to={to} className="alan-karti" style={{ background: renk }}>{ic}</Link>
                : <div key={ad} className="alan-karti" style={{ background: renk }}>{ic}</div>
            })}
          </div>
        </section>
      )}

      <div className="iki-sutun" style={{ gridTemplateColumns: sadeMod ? '1fr' : '1fr 1fr' }}>
        <DuyguKarti duygular={DUYGULAR} />
        {!sadeMod && (
          <section className="kart">
            <h2>Kesirler yolculuğum</h2>
            <div className="taslar suslu" aria-hidden="true">
              {Object.keys(ADIM_ADLARI).map((m) => (
                <span key={m} className="tas" style={{ flex: 1, height: 12, background: skorDurumu(o.skorlar[m]).sinif === 'guclu' ? '#2E7D5B' : m === anlatilan ? 'var(--mavi)' : 'var(--cizgi-koyu)' }} />
              ))}
            </div>
            <ul className="liste-tik kucuk">
              {Object.entries(ADIM_ADLARI).map(([m, ad]) => {
                const d = skorDurumu(o.skorlar[m])
                return (
                  <li key={m}>
                    <Ikon ad={d.sinif === 'guclu' ? 'tik' : 'ok'} kalinlik={2.6} />
                    <span><b>{m}</b> {ad}{m === anlatilan ? ' (şimdi)' : ''} · <span className="soluk">{d.ad}</span></span>
                  </li>
                )
              })}
            </ul>
          </section>
        )}
      </div>

      <nav className="sade-alt sutun" aria-label="Diğer sayfalar" style={{ gap: 8 }}>
        <b style={{ fontFamily: 'Nunito' }}>Diğer sayfalar</b>
        <div className="satir" style={{ flexWrap: 'wrap', gap: 20 }}>
          {alanlar.filter((a) => a[4]).map(([ad, , , , to]) => <Link key={ad} to={to}>{ad}</Link>)}
        </div>
      </nav>
    </Kabuk>
  )
}

function Kabuk({ children }) {
  return (
    <div className="sayfa">
      <CocukUst />
      <main className="cocuk-icerik">{children}</main>
    </div>
  )
}
