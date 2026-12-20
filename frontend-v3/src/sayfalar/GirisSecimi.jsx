import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAyarlar } from '../Ayarlar'
import Ikon from '../bilesenler/Ikon'
import { Avatar, HataKutusu, Yukleniyor } from '../bilesenler/Ortak'
import { CocukUst } from '../bilesenler/Ust'
import { useVeri } from '../yardimci'

// 00 Giriş seçimi: iki yol, aynı köprü.
export default function GirisSecimi() {
  const { veri, hata, yukleniyor, yenile } = useVeri(api.sinif)
  const { setAktifOgrenci } = useAyarlar()
  const git = useNavigate()
  const ogrenciler = veri?.ogrenciler || []
  const ozel = ogrenciler.filter((o) => o.kademeli_program?.aktif)
  const diger = ogrenciler.filter((o) => !o.kademeli_program?.aktif)

  const sec = (o, yol) => {
    setAktifOgrenci(o)
    git(yol)
  }

  return (
    <div className="sayfa">
      <CocukUst />
      <main className="cocuk-icerik" style={{ alignItems: 'center' }}>
        <div className="sutun" style={{ alignItems: 'center', textAlign: 'center', gap: 10, marginTop: 24 }}>
          <div className="ust-baslik" style={{ color: 'var(--mavi)' }}>Hoş geldin</div>
          <h1 style={{ fontSize: 52 }}>Nasıl başlamak istersin?</h1>
          <p className="soluk">İkisi de aynı derse, aynı köprüye çıkar. Yalnızca başlangıç yolu farklıdır.</p>
        </div>
        {yukleniyor && <Yukleniyor />}
        <HataKutusu hata={hata} tekrar={yenile} />
        <div className="iki-sutun" style={{ gridTemplateColumns: '1fr 1fr', width: '100%', maxWidth: 1180 }}>
          <GirisKarti
            zemin="var(--mavi-zemin)" gorsel="/gorseller/kesir.jpg" baslik="Öğrenci girişi"
            metin="Kısa teşhisi çöz, sana uygun arkadaşla eşleş ve birlikte çalış."
            maddeler={['Kısa teşhis, süre baskısı yok', 'Arkadaşınla eşleşme ve köprü kartı', 'Uzman istasyonunda anlat ya da dinle']}
            ogrenciler={diger} sec={(o) => sec(o, `/ogrenci/${o.id}`)} dugmeRengi="var(--mavi)"
          />
          <GirisKarti
            zemin="var(--nane-zemin)" gorsel="/gorseller/tren.jpg" baslik="Özel öğrenci girişi"
            metin="Önce yapay zekâ ile ısın, sonra tanıdık bir arkadaşınla adım adım başla."
            maddeler={['Yapay zekâ ile prova ve geri bildirim', '“Bugün ne olacak?” kartı ve yol haritası', 'Tanıdık arkadaş, sade mod ve her an mola']}
            ogrenciler={ozel} sec={(o) => sec(o, `/ozel/${o.id}`)} dugmeRengi="var(--murekkep)"
          />
        </div>
        <div className="etiket" style={{ border: '2px solid var(--cizgi-koyu)', padding: '10px 18px', alignSelf: 'center' }}>
          <Ikon ad="kisiler" boyut={18} /> Öğretmenin bu seçimi senin için kaydedebilir. İstediğin zaman değiştirebilirsin.
        </div>
      </main>
    </div>
  )
}

function GirisKarti({ zemin, gorsel, baslik, metin, maddeler, ogrenciler, sec, dugmeRengi }) {
  return (
    <section className="kart" style={{ background: zemin, padding: 0, overflow: 'hidden', gap: 0 }}>
      <img src={gorsel} alt="" style={{ height: 240, width: '100%', objectFit: 'cover' }} />
      <div className="sutun" style={{ padding: 28, gap: 14 }}>
        <h2 style={{ fontSize: 30 }}>{baslik}</h2>
        <p>{metin}</p>
        <ul className="liste-tik">
          {maddeler.map((m) => <li key={m}><Ikon ad="tik" kalinlik={2.6} />{m}</li>)}
        </ul>
        <div className="sutun" style={{ gap: 8, marginTop: 8 }}>
          <b style={{ fontFamily: 'Nunito', fontSize: 18 }}>Kim olduğunu seç</b>
          <div className="satir" style={{ flexWrap: 'wrap', gap: 10 }}>
            {ogrenciler.map((o) => (
              <button key={o.id} type="button" className="cip satir" style={{ gap: 8, padding: '6px 14px 6px 6px' }} onClick={() => sec(o)}>
                <Avatar ad={o.ad} boyut={36} />
                {o.ad}
                <Ikon ad="ok" boyut={16} renk={dugmeRengi} />
              </button>
            ))}
            {!ogrenciler.length && <span className="soluk kucuk">Bu yolda henüz öğrenci yok.</span>}
          </div>
        </div>
      </div>
    </section>
  )
}
