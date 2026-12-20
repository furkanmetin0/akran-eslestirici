import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, oturumaKatil } from '../api'
import Ikon from '../bilesenler/Ikon'
import Yuz from '../bilesenler/Yuz'
import { Avatar, Dugme, HataKutusu, Yukleniyor } from '../bilesenler/Ortak'
import { CocukUst } from '../bilesenler/Ust'
import { ADIM_ADLARI, enGucluAdim, useOgrenci, useVeri } from '../yardimci'

const DUYGULAR = [
  ['iyi', 'İyi'], ['sakin', 'Sakin'], ['yorgun', 'Yorgun'], ['endiseli', 'Endişeli'], ['bilmiyorum', 'Bilmiyorum'],
]
const KARE_STILI = {
  'Kiminle?': ['#FFF1EA', 'kisiler', '#9A4F2C'],
  'Ne yapacağız?': ['#EEF8F2', 'oyun', '#1F5A41'],
  'Kaç dakika?': ['#EAF5FF', 'saat', '#2F6FA8'],
  'Nasıl biter?': ['#F6F3FF', 'bayrak', '#5B4BA8'],
}

// 04 Özel öğrenci paneli · Isınma (ve 07'nin öğrencinin gördüğü kısmı)
export default function OzelPanel() {
  const { id } = useParams()
  const ogr = useOgrenci(id)
  const bugun = useVeri(() => api.bugun(id), [id])
  const harita = useVeri(() => api.yolHaritasi(id), [id], 5000) // öğretmen onayını görmek için yoklanır
  const sinif = useVeri(api.sinif)

  if (ogr.yukleniyor && !ogr.veri) return <Kabuk><Yukleniyor /></Kabuk>
  if (!ogr.veri) return <Kabuk><HataKutusu hata={ogr.hata} tekrar={ogr.yenile} /></Kabuk>
  const o = ogr.veri
  const asama = harita.veri?.mevcut_asama ?? o.kademeli_program.asama

  return (
    <Kabuk>
      <div className="selam">
        <Avatar ad={o.ad} boyut={72} />
        <div>
          <h1>Merhaba {o.ad}</h1>
          <p className="soluk">Bugün Aşama {asama}: {harita.veri?.asamalar?.[asama]?.ad || '…'}. Önce nasıl hissettiğini seçebilirsin.</p>
        </div>
        <span className="bosluk" />
        <Link to={`/cocuk/${id}`} className="ok-link">Benim alanım <Ikon ad="ok" /></Link>
      </div>

      <YeniAsamaBandi id={id} asama={asama} bugun={bugun.veri} />

      <div className="iki-sutun">
        <div className="sutun" style={{ gap: 24 }}>
          <DuyguKarti />
          <BugunKarti bugun={bugun} />
          <ProvaKarti ogrenci={o} />
        </div>
        <div className="sutun" style={{ gap: 24 }}>
          <GorevKarti ogrenci={o} bugun={bugun.veri} hata={bugun.hata} />
          <YolHaritasi id={id} harita={harita} />
          <SinifaAcilma ogrenci={o} asama={asama} />
          <TanidikArkadaslar ogrenci={o} sinif={sinif.veri} />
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

export function DuyguKarti({ duygular = DUYGULAR }) {
  const [secili, setSecili] = useState(null)
  const [yanit, setYanit] = useState(null)
  const sec = async (d) => {
    setSecili(d)
    try {
      const r = await api.checkin(d === 'mutlu' ? 'iyi' : d === 'dusunceli' ? 'bilmiyorum' : d)
      setYanit(r.mesaj)
    } catch {
      setYanit('Teşekkürler. Hazır olduğunda başlayabiliriz.')
    }
  }
  return (
    <section className="kart">
      <div className="kart-ust">
        <h2>Bugün nasıl hissediyorsun?</h2>
        <span className="soluk kucuk">İsteğe bağlı · Kaydedilmez</span>
      </div>
      <div className="duygu-izgara" role="radiogroup" aria-label="Duygu">
        {duygular.map(([d, ad]) => (
          <button key={d} type="button" role="radio" aria-checked={secili === d}
            className={`duygu ${secili === d ? 'secili' : ''}`} onClick={() => sec(d)}>
            <Yuz tur={d} />
            {ad}
          </button>
        ))}
      </div>
      {yanit && <div className="not-kutusu" role="status">{yanit} Hazır olduğunda “Bugün ne olacak?” kartına bak.</div>}
    </section>
  )
}

function BugunKarti({ bugun }) {
  const v = bugun.veri
  return (
    <section className="kart">
      <h2>Bugün ne olacak?</h2>
      <HataKutusu hata={bugun.hata} tekrar={bugun.yenile} />
      {v && (
        <>
          <div className="dort-kare">
            {v.kareler.map((k) => {
              const [zemin, ikon, renk] = KARE_STILI[k.baslik] || ['#fff', 'liste', '#2B3A55']
              return (
                <div key={k.baslik} style={{ background: zemin }}>
                  <b>
                    <span className="ikon-kutu" style={{ width: 36, height: 36, borderRadius: 12, background: '#fff' }}>
                      <Ikon ad={ikon} renk={renk} />
                    </span>
                    {k.baslik}
                    {k.baslik === 'Kiminle?' && v.es && <Avatar ad={v.es.ad} boyut={40} />}
                  </b>
                  <span>{k.metin}</span>
                </div>
              )
            })}
          </div>
          <div className="sutun" style={{ gap: 6 }}>
            <b style={{ fontFamily: 'Nunito' }}>Her zaman</b>
            <ul className="liste-tik kucuk">
              {v.her_zaman.map((m) => <li key={m}><Ikon ad="tik" kalinlik={2.6} />{m}</li>)}
            </ul>
          </div>
        </>
      )}
    </section>
  )
}

const HAZIR_PARCALAR = ['Örnek vereyim:', 'Önce paydaya bakarım.', 'Emin değilim.']

function ProvaKarti({ ogrenci }) {
  const [adim, setAdim] = useState(enGucluAdim(ogrenci.skorlar))
  const [metin, setMetin] = useState('')
  const [sonuc, setSonuc] = useState(null)
  const [hata, setHata] = useState(null)
  const [bekliyor, setBekliyor] = useState(false)

  const gonder = async () => {
    setBekliyor(true)
    setHata(null)
    try {
      setSonuc(await api.prova(ogrenci.id, adim, metin.trim()))
      const k = `prova:${ogrenci.id}`
      localStorage.setItem(k, String(Number(localStorage.getItem(k) || 0) + 1))
    } catch (e) {
      setHata(e.message)
    } finally {
      setBekliyor(false)
    }
  }

  return (
    <section className="kart yz-kart">
      <div className="satir">
        <span className="ikon-kutu" style={{ background: '#fff' }}><Ikon ad="isik" renk="#5B4BA8" /></span>
        <div>
          <h2>Yapay zekâ ile ısınma</h2>
          <p className="soluk kucuk">Prova · Güçlü olduğun adımı yazarak anlat</p>
        </div>
      </div>
      <div className="satir" style={{ flexWrap: 'wrap', gap: 8 }} role="radiogroup" aria-label="Adım">
        {Object.keys(ADIM_ADLARI).map((m) => (
          <button key={m} type="button" role="radio" aria-checked={adim === m} className={`cip ${adim === m ? 'secili' : ''}`}
            onClick={() => setAdim(m)}>
            {m}{ogrenci.gucluler?.includes(m) ? ' · güçlü' : ''}
          </button>
        ))}
      </div>
      <label className="sutun" style={{ gap: 6 }}>
        <span className="kucuk"><b>Adım {adim} · {ADIM_ADLARI[adim]}</b> · Senin anlatımın</span>
        <textarea className="metin-alani" value={metin} onChange={(e) => setMetin(e.target.value)} maxLength={1000}
          placeholder="Arkadaşına nasıl anlatırdın? Kısa yazman yeterli." />
      </label>
      <div className="satir" style={{ flexWrap: 'wrap', gap: 8 }}>
        {HAZIR_PARCALAR.map((p) => (
          <button key={p} type="button" className="cip" onClick={() => setMetin((m) => (m ? m + ' ' : '') + p)}>{p}</button>
        ))}
        <span className="bosluk" />
        <Dugme tur="mavi" ikon="ok" disabled={!metin.trim() || bekliyor} onClick={gonder}>
          {bekliyor ? 'Bakılıyor…' : 'Geri bildirim al'}
        </Dugme>
      </div>
      <HataKutusu hata={hata} />
      {sonuc && (
        <div className="geri-bildirim" role="status">
          <span><b>İyi yaptığın:</b> {sonuc.geri_bildirim.olumlu}</span>
          <span><b>Bir öneri:</b> {sonuc.geri_bildirim.oneri}</span>
          <span><b>Arkadaşın sorabilir:</b> “{sonuc.geri_bildirim.arkadasin_sorabilir}”</span>
        </div>
      )}
      {sonuc && (
        <div className="satir">
          <Dugme tur="cizgi" ikon="yenile" onClick={() => { setSonuc(null); setMetin('') }}>Tekrar dene</Dugme>
          <span className="soluk kucuk">Puan yok. İstediğin kadar deneyebilirsin.</span>
        </div>
      )}
    </section>
  )
}

function GorevKarti({ ogrenci, bugun, hata }) {
  const git = useNavigate()
  const [bekliyor, setBekliyor] = useState(false)
  const [sorun, setSorun] = useState(null)
  const oyun = useVeri(() => api.oyunlar(ogrenci.tercih_profili.ilgi_alani), [ogrenci.tercih_profili.ilgi_alani])

  if (!bugun) return hata ? null : <Yukleniyor />
  const es = bugun.es
  const isinma = bugun.oturum_tipi === 'isinma'
  const baslik = !es
    ? 'Bugün eşleşme yok'
    : isinma
      ? `${es.ad} ile ${oyun.veri?.[0]?.ad || 'Yarım harita'}`
      : `${es.ad} ile Kesir İstasyonu`

  const basla = async () => {
    setBekliyor(true)
    setSorun(null)
    try {
      await api.hazirim(ogrenci.id, true)
      const oid = await oturumaKatil(ogrenci.id, es.id)
      git(`/oturum/${oid}/${ogrenci.id}`)
    } catch (e) {
      setSorun(e.message)
      setBekliyor(false)
    }
  }

  return (
    <section className="gorev-kart">
      <span className="soluk kucuk">Şimdiki görev</span>
      <h2>{baslik}</h2>
      <p className="soluk">
        {!es ? 'Öğretmenin tanıdık arkadaşlarını seçince burada görünür.' : `${es.ad} da “Hazırım” deyince oyun başlar.`}
      </p>
      {es && (
        <Dugme tur="nane" ikon="ok" disabled={bekliyor} onClick={basla} style={{ alignSelf: 'flex-start' }}>
          {bekliyor ? 'Hazırlanıyor…' : 'Hazırım'}
        </Dugme>
      )}
      {sorun && <p className="kucuk" style={{ color: '#FFF1B8' }}>{sorun}</p>}
    </section>
  )
}

function YolHaritasi({ id, harita }) {
  const [sorun, setSorun] = useState(null)
  const v = harita.veri
  if (!v) return <HataKutusu hata={harita.hata} tekrar={harita.yenile} />
  const geriDon = async () => {
    setSorun(null)
    try {
      await api.asamaDegistir(id, v.mevcut_asama - 1)
      harita.yenile()
    } catch (e) {
      setSorun(e.message)
    }
  }
  return (
    <section className="kart">
      <div className="kart-ust">
        <h2>Yol haritam</h2>
        <span className="ok-link kucuk">{v.harita_adi}</span>
      </div>
      <div className="duraklar suslu" aria-hidden="true">
        {v.duraklar.map((d, i) => (
          <div key={d.no} className="satir" style={{ flex: i ? 1 : 'none', gap: 0, alignItems: 'flex-start' }}>
            {i > 0 && <span className={`ray ${d.acik ? 'acik' : ''}`} style={{ marginTop: 9 }} />}
            <span className={`durak ${d.acik ? 'acik' : ''}`}><i />{d.ad}</span>
          </div>
        ))}
      </div>
      <ol className="asama-listesi">
        {v.asamalar.map((a) => (
          <li key={a.no} className={a.durum}>
            <span className="asama-isaret" style={{
              background: a.durum === 'tamamlandi' ? '#2E7D5B' : a.durum === 'simdiki' ? 'var(--mavi)' : 'var(--cizgi)',
              color: a.durum === 'kilitli' ? 'var(--soluk)' : '#fff',
            }}>
              {a.durum === 'tamamlandi' ? <Ikon ad="tik" kalinlik={3} /> : a.durum === 'kilitli' ? <Ikon ad="kilit" boyut={16} /> : a.no}
            </span>
            <div className="bosluk">
              <b style={{ fontFamily: 'Nunito', fontWeight: 900 }}>Aşama {a.no} · {a.ad}</b>
              <div className="soluk kucuk">{a.ne_yaparsin}</div>
            </div>
            <span className="kucuk" style={{ color: a.durum === 'simdiki' ? 'var(--mavi)' : 'var(--soluk)', fontWeight: 600 }}>
              {a.durum === 'tamamlandi' ? 'Tamamlandı' : a.durum === 'simdiki' ? 'Şimdi buradasın' : 'Öğretmen açar'}
            </span>
          </li>
        ))}
      </ol>
      {v.mevcut_asama > 0 && (
        <Dugme tur="sade" ikon="geri" onClick={geriDon}>Önceki aşamaya dön</Dugme>
      )}
      {sorun && <p className="soluk kucuk">{sorun}</p>}
    </section>
  )
}

// 07 · 1. adım: öğrencinin kendi panelinde gördüğü ilerleme.
// Ölçütler backend'deki öğretmen önerisi kuralıyla aynı (ogretmen/kurallar.py).
function SinifaAcilma({ ogrenci, asama }) {
  if (asama >= 3) return null
  const k = ogrenci.katilim
  const prova = Number(localStorage.getItem(`prova:${ogrenci.id}`) || 0)
  const satirlar = [
    ['Yapay zekâ ile prova', Math.min(prova, 4), 4],
    ['Arkadaşla tamamlanan oturum', Math.min(k.tamamlanan_oturum, 3), 3],
    ['“Hazırım” dedin', k.hazirim ? 1 : 0, 1],
  ]
  const hazir = k.tamamlanan_oturum >= 3 && k.mola <= 1 && k.hazirim
  return (
    <section className="kart">
      <div className="satir">
        <span className="ikon-kutu" style={{ background: 'var(--lavanta-zemin)' }}><Ikon ad="kopru" renk="#5B4BA8" /></span>
        <div>
          <h2>Sınıfa açılma</h2>
          <p className="soluk kucuk">Yapay zekâ önerir, öğretmen onaylar</p>
        </div>
      </div>
      <p className="kucuk">
        {hazir
          ? 'Çok güzel ilerliyorsun. Bir sonraki aşamaya hazır olabilirsin. Öğretmeninin onayı bekleniyor. Acele yok, tanıdık arkadaşlarınla devam edebilirsin.'
          : 'Yapay zekâ ilerlemeni izliyor. Adımlar tamamlanınca öğretmenine “hazır olabilir” önerisi gider.'}
      </p>
      {satirlar.map(([ad, n, hedef]) => (
        <div key={ad} className="ilerleme-satiri">
          <span>{ad}</span>
          <b style={{ textAlign: 'right' }}>{n} / {hedef}</b>
          <div className={`cubuk ${n >= hedef ? 'yesil' : ''}`}><span style={{ width: `${(n / hedef) * 100}%` }} /></div>
        </div>
      ))}
      <p className="soluk kucuk">Duygu check-in'i karara girmez. Karar her zaman öğretmenindir.</p>
    </section>
  )
}

function TanidikArkadaslar({ ogrenci, sinif }) {
  const adlar = Object.fromEntries((sinif?.ogrenciler || []).map((o) => [o.id, o.ad]))
  const liste = ogrenci.kademeli_program.tanidik_akranlar
  return (
    <section className="kart">
      <h2>Tanıdık arkadaşlarım</h2>
      <p className="soluk kucuk">Öğretmenin en fazla 3 arkadaş seçer. Isınmada yalnızca onlarla eşleşirsin.</p>
      <div className="akranlar">
        {[0, 1, 2].map((i) =>
          liste[i] ? (
            <div key={i} className="akran"><Avatar ad={adlar[liste[i]] || liste[i]} boyut={72} />{adlar[liste[i]] || liste[i]}</div>
          ) : (
            <div key={i} className="akran soluk"><span className="bos-akran" />Boş</div>
          ),
        )}
      </div>
    </section>
  )
}

// 07 · 3. adım: öğretmen onaylayınca öğrencinin panelinde bir kez görünür.
function YeniAsamaBandi({ id, asama, bugun }) {
  const anahtar = `gorulenAsama:${id}`
  const [gorulen, setGorulen] = useState(() => Number(localStorage.getItem(anahtar) ?? asama))
  if (localStorage.getItem(anahtar) === null) localStorage.setItem(anahtar, String(asama))
  if (asama <= gorulen) return null
  const tamam = () => {
    localStorage.setItem(anahtar, String(asama))
    setGorulen(asama)
  }
  return (
    <section className="kutlama" role="status">
      <span className="etiket" style={{ background: 'var(--nane)' }}><Ikon ad="tik" boyut={16} /> Yeni bir aşama açıldı</span>
      <h2>Öğretmenin onayladı. Artık Aşama {asama}'desin.</h2>
      {bugun && <p>{bugun.kareler.map((k) => k.metin).join(' ')}</p>}
      <div className="satir" style={{ flexWrap: 'wrap' }}>
        <Dugme tur="koyu" onClick={tamam}>Tamam, gördüm</Dugme>
        <span className="soluk kucuk">Önceki aşamaya dönmek her zaman serbest. Yol haritanda “Önceki aşamaya dön” düğmesi var.</span>
      </div>
    </section>
  )
}
