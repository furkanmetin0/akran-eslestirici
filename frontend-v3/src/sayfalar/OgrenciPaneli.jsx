import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, oturumaKatil } from '../api'
import Ikon from '../bilesenler/Ikon'
import { Avatar, Dugme, HataKutusu, SkorCipi, Yukleniyor } from '../bilesenler/Ortak'
import { CocukUst } from '../bilesenler/Ust'
import { ADIM_ADLARI, ek, skorDurumu, useOgrenci, useVeri } from '../yardimci'

// 06 Öğrenci paneli · Çalışma
export default function OgrenciPaneli() {
  const { id } = useParams()
  const ogr = useOgrenci(id)
  const sinif = useVeri(api.sinif)
  const eslesme = useVeri(() => api.eslestir(id), [id])
  const rehber = useVeri(api.akranRehberi)

  const cift = eslesme.veri?.ciftler?.[0]
  const esId = cift ? (cift.ogrenci_a === id ? cift.ogrenci_b : cift.ogrenci_a) : null
  const adlar = Object.fromEntries((sinif.veri?.ogrenciler || []).map((x) => [x.id, x]))

  if (!ogr.veri) {
    return <Kabuk>{ogr.yukleniyor ? <Yukleniyor /> : <HataKutusu hata={ogr.hata} tekrar={ogr.yenile} />}</Kabuk>
  }
  const o = ogr.veri
  const es = esId ? adlar[esId] : null

  return (
    <Kabuk>
      <div className="selam">
        <Avatar ad={o.ad} boyut={72} />
        <div>
          <h1>Merhaba {o.ad}</h1>
          <p className="soluk">{sinif.veri?.konu || '5. sınıf Kesirler'} · Teşhisin hazır{es ? ', eşleşmen bulundu' : ''}.</p>
        </div>
      </div>
      <div className="iki-sutun" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="sutun" style={{ gap: 24 }}>
          <AcikHaritam ogrenci={o} />
          <EslesmeKarti ben={o} es={es} cift={cift} durum={eslesme} />
        </div>
        <div className="sutun" style={{ gap: 24 }}>
          {es && <KopruKarti ben={o} es={es} />}
          {rehber.veri && (
            <section className="kart" style={{ background: 'var(--seftali-zemin)', border: 'none' }}>
              <h2>{rehber.veri.baslik}</h2>
              <p className="soluk kucuk">
                Herkes için kısa rehber.
                {es && es.tercih_profili?.iletisim === 'yazili' && ` ${es.ad} yazarak konuşmayı seviyor.`}
                {es && es.tercih_profili?.iletisim === 'hazir_cumle' && ` ${es.ad} hazır cümlelerle konuşmayı seviyor.`}
              </p>
              <ul className="liste-tik kucuk">
                {rehber.veri.maddeler.map((m) => <li key={m}><Ikon ad="tik" kalinlik={2.6} />{m}</li>)}
              </ul>
            </section>
          )}
          <section className="kart satir" style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
            <span className="ikon-kutu" style={{ background: 'var(--nane-zemin)' }}><Ikon ad="yildiz" renk="#1F5A41" /></span>
            <div className="sutun" style={{ gap: 4 }}>
              <h2 style={{ fontSize: 20 }}>Köprü taşı seni bekliyor</h2>
              <p className="soluk kucuk">
                Uzman istasyonunda anlama kontrolü doğru yapılınca köprüye bir taş eklenir ve öğrenen arkadaşın skoru güncellenir.
              </p>
            </div>
          </section>
        </div>
      </div>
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

function AcikHaritam({ ogrenci }) {
  return (
    <section className="kart">
      <div className="kart-ust">
        <h2>Açık haritam</h2>
        <Link to={`/teshis/${ogrenci.id}`} className="ok-link kucuk">Teşhisi yeniden çöz</Link>
      </div>
      <div className="sutun" style={{ gap: 14 }}>
        {Object.entries(ADIM_ADLARI).map(([m, ad]) => {
          const skor = ogrenci.skorlar?.[m] ?? 0
          const d = skorDurumu(skor)
          return (
            <div key={m} className="satir" style={{ gap: 14 }}>
              <b style={{ fontFamily: 'Nunito', width: 34 }}>{m}</b>
              <span style={{ flex: 1.4, fontSize: 16 }}>{ad}</span>
              <div className={`cubuk ${d.sinif === 'guclu' ? 'yesil' : ''}`} style={{ flex: 1 }}>
                <span style={{ width: `${skor * 100}%`, background: d.sinif === 'acik' ? '#E9B872' : undefined }} />
              </div>
              <SkorCipi skor={skor} />
            </div>
          )
        })}
      </div>
      <p className="soluk kucuk">Güçlü: 0,75 ve üstü · Açık: 0,50'nin altı</p>
    </section>
  )
}

function EslesmeKarti({ ben, es, cift, durum }) {
  const git = useNavigate()
  const [hata, setHata] = useState(null)
  const [bekliyor, setBekliyor] = useState(false)
  if (durum.yukleniyor && !durum.veri) return <Yukleniyor metin="Eşleşmen aranıyor…" />
  if (!cift || !es) {
    return (
      <section className="kart">
        <h2>Eşleşme bekleniyor</h2>
        <p className="soluk">Şu an sana uygun bir arkadaş bulunamadı. Öğretmenin sınıfı eşleştirince burada görünür.</p>
        <HataKutusu hata={durum.hata} tekrar={durum.yenile} />
      </section>
    )
  }
  const benA = cift.ogrenci_a === ben.id
  const benOgrenirim = benA ? cift.a_ogrenir : cift.b_ogrenir
  const esOgrenir = benA ? cift.b_ogrenir : cift.a_ogrenir

  const basla = async () => {
    setBekliyor(true)
    setHata(null)
    try {
      const oid = await oturumaKatil(ben.id, es.id)
      git(`/oturum/${oid}/${ben.id}`)
    } catch (e) {
      setHata(e.message)
      setBekliyor(false)
    }
  }

  return (
    <section className="kart" style={{ background: 'var(--mavi-zemin)', border: 'none' }}>
      <div className="kart-ust">
        <h2>Eşleşmen hazır</h2>
        <span className="etiket">{cift.karsilikli ? 'İki yönlü eşleşme' : 'Tek yönlü eşleşme'}</span>
      </div>
      <div className="satir" style={{ justifyContent: 'space-between' }}>
        <div className="akran"><Avatar ad={ben.ad} boyut={72} />{ben.ad}</div>
        <div className="sutun" style={{ alignItems: 'center', flex: 1, gap: 4 }}>
          <span className="etiket" style={{ font: '800 16px Nunito', alignSelf: 'center' }}>
            {(esOgrenir[0] || '–')} ⇄ {(benOgrenirim[0] || '–')}
          </span>
          <span style={{ height: 3, background: '#A9D3F2', width: '100%', borderRadius: 2 }} />
        </div>
        <div className="akran"><Avatar ad={es.ad} boyut={72} />{es.ad}</div>
      </div>
      <p><b>Neden eşleştiniz?</b> {cift.neden}</p>
      {cift.kontrol_eden && <p className="soluk kucuk">Bu ikiliye bir arkadaş daha kontrol eden olarak katılıyor.</p>}
      <Dugme tur="mavi" ikon="ok" disabled={bekliyor} onClick={basla} style={{ alignSelf: 'flex-start' }}>
        {bekliyor ? 'Hazırlanıyor…' : 'Oturuma başla'}
      </Dugme>
      <HataKutusu hata={hata} />
    </section>
  )
}

function KopruKarti({ ben, es }) {
  const kart = useVeri(() => api.kopruKarti(ben.id, es.id), [ben.id, es.id])
  const v = kart.veri
  return (
    <section className="kart">
      <div className="satir">
        <span className="ikon-kutu" style={{ background: 'var(--lavanta-zemin)' }}><Ikon ad="isik" renk="#5B4BA8" /></span>
        <div>
          <h2>Köprü kartı</h2>
          <p className="soluk kucuk">{v?.kaynak === 'llm' ? 'Yapay zekâ ile hazırlandı' : 'Hazır karttan'} · cevabı söylemez</p>
        </div>
      </div>
      {kart.yukleniyor && !v && <Yukleniyor metin="Kart hazırlanıyor…" />}
      <HataKutusu hata={kart.hata} tekrar={kart.yenile} />
      {v && (() => {
        const anlatanBen = v.odak.anlatan === ben.id
        const benimSatirlar = v.kart.diyalog.filter((d) => (d.kim === 'anlatan') === anlatanBen)
        return (
          <>
            <div className="kopru-karti-bolum" style={{ background: 'var(--seftali-zemin)' }}>
              <b>{anlatanBen ? 'Anlatırken' : 'Sana hazırlık sorusu'}</b>
              {benimSatirlar.map((d, i) => <span key={i}>{d.metin}</span>)}
            </div>
            <div className="kopru-karti-bolum" style={{ background: 'var(--nane-zemin)' }}>
              <b>Bugünkü adım</b>
              <span>
                {anlatanBen ? `Sen ${ek.e(es.ad)}` : `${es.ad} sana`} {v.odak.adim} · {ADIM_ADLARI[v.odak.adim]} adımını anlatacak{anlatanBen ? 'sın' : ''}.
              </span>
            </div>
            <div className="kopru-karti-bolum" style={{ background: 'var(--limon-zemin)' }}>
              <div className="satir" style={{ justifyContent: 'space-between' }}>
                <b>Ortak mini görev</b>
                <span className="satir kucuk" style={{ gap: 6 }}><Ikon ad="saat" boyut={16} />60 saniye</span>
              </div>
              <span>{v.kart.ortak_gorev.soru}</span>
              <span className="soluk kucuk">{v.kart.ortak_gorev.secenekler.join(' · ')}</span>
            </div>
          </>
        )
      })()}
    </section>
  )
}
