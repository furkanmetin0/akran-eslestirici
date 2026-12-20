import { useState } from 'react'
import { api } from '../api'
import Ikon from '../bilesenler/Ikon'
import IsiHaritasi from '../bilesenler/IsiHaritasi'
import { Avatar, Dugme, HataKutusu, Yukleniyor } from '../bilesenler/Ortak'
import { SiteUst } from '../bilesenler/Ust'
import { ADIM_ADLARI, useVeri } from '../yardimci'

// Öğretmen paneli: ısı haritası, öneriler (07 · 2. adım: öğretmen onaylar), eşleşmeler, kademeli program.
export default function OgretmenPaneli() {
  const ozet = useVeri(api.ogretmenOzeti, [], 3000) // canlı: 3 saniyede bir
  const sinif = useVeri(api.sinif)
  const [mesaj, setMesaj] = useState(null)
  const v = ozet.veri

  const sifirla = async () => {
    await api.sifirla()
    Object.keys(localStorage).filter((k) => /^(oturum|gorulenAsama|prova):/.test(k)).forEach((k) => localStorage.removeItem(k))
    setMesaj('Demo başlangıç durumuna döndü.')
    ozet.yenile()
    sinif.yenile()
  }

  return (
    <div className="sayfa">
      <SiteUst arkaPlan="var(--mavi-acik)" />
      <main className="cocuk-icerik">
        <div className="kart-ust">
          <div>
            <div className="ust-baslik" style={{ color: 'var(--mavi)' }}>Öğretmen paneli</div>
            <h1 style={{ fontSize: 44 }}>{sinif.veri?.konu || 'Sınıfım'}</h1>
          </div>
          <div className="satir">
            <span className="etiket" style={{ background: 'var(--nane-zemin)' }}>
              <span style={{ width: 8, height: 8, borderRadius: 4, background: '#2E7D5B' }} />Canlı
            </span>
            <Dugme tur="sade" ikon="yenile" onClick={sifirla}>Demoyu sıfırla</Dugme>
          </div>
        </div>
        {mesaj && <div className="durum-kutusu" role="status">{mesaj}</div>}
        {ozet.yukleniyor && !v && <Yukleniyor />}
        <HataKutusu hata={ozet.hata} tekrar={ozet.yenile} />

        {v && (
          <div className="iki-sutun">
            <div className="sutun" style={{ gap: 24 }}>
              <section className="kart">
                <div className="kart-ust">
                  <h2>Isı haritası</h2>
                  <span className="soluk kucuk">Güçlü ≥ 0,75 · Açık &lt; 0,50</span>
                </div>
                <IsiHaritasi ogrenciler={v.ogrenciler} adimAdlari={ADIM_ADLARI} />
                <div className="satir kucuk soluk" style={{ flexWrap: 'wrap' }}>
                  {Object.entries(v.isi_haritasi).map(([m, n]) => (
                    <span key={m} className="etiket" style={{ background: 'var(--limon-zemin)' }}>{m}: {n} öğrencide açık</span>
                  ))}
                </div>
              </section>
              <Eslesmeler />
              <KademeliProgram sinif={sinif} yenile={() => { sinif.yenile(); ozet.yenile() }} />
            </div>
            <div className="sutun" style={{ gap: 24 }}>
              <SinifKoprusu kopru={v.sinif_koprusu} />
              <Oneriler oneriler={v.oneriler} ogrenciler={sinif.veri?.ogrenciler || []} yenile={ozet.yenile} />
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

function SinifKoprusu({ kopru }) {
  return (
    <section className="kart" style={{ background: kopru.tamamlandi ? 'var(--nane-zemin)' : '#fff' }}>
      <div className="kart-ust">
        <h2>Sınıf köprüsü</h2>
        <b>{kopru.tas} / {kopru.hedef} taş</b>
      </div>
      <div className="taslar" aria-hidden="true">
        {Array.from({ length: kopru.hedef }, (_, i) => <span key={i} className={`tas ${i < kopru.tas ? 'dolu' : ''}`} style={{ flex: 1, height: 24 }} />)}
      </div>
      <p className="soluk kucuk">
        {kopru.tamamlandi ? 'Köprü tamamlandı. Sınıfça bir adımı birlikte kapattınız.' : 'Uzman istasyonunda her doğru anlama kontrolü köprüye bir taş ekler.'}
      </p>
    </section>
  )
}

function Oneriler({ oneriler, ogrenciler, yenile }) {
  const [bekleyen, setBekleyen] = useState([]) // "Şimdilik bekle" yalnızca bu ekranda gizler
  const [hata, setHata] = useState(null)
  const [son, setSon] = useState(null)
  const adlar = Object.fromEntries(ogrenciler.map((o) => [o.id, o]))

  const karar = async (oneri, k) => {
    setHata(null)
    try {
      await api.oneriKarari(oneri.id, k)
      setSon(k === 'uygula' ? `Uygulandı: ${oneri.metin}` : 'Öneri yok sayıldı.')
      yenile()
    } catch (e) {
      setHata(e.message)
    }
  }

  const gorunen = oneriler.filter((o) => !bekleyen.includes(o.id))
  return (
    <section className="kart">
      <div className="kart-ust">
        <h2>Öneriler</h2>
        <span className="soluk kucuk">Sistem önerir, karar sizindir</span>
      </div>
      {son && <div className="not-kutusu" role="status">{son}</div>}
      <HataKutusu hata={hata} />
      {gorunen.length === 0 && <p className="soluk">Şu an yeni öneri yok.</p>}
      {gorunen.map((o) => {
        const ogr = adlar[o.ogrenci]
        const asama = o.tur === 'asama_gecisi'
        return (
          <div key={o.id} className={`oneri ${asama ? 'asama' : ''}`}>
            <div className="satir">
              {ogr && <Avatar ad={ogr.ad} boyut={44} />}
              <div className="bosluk">
                <b style={{ fontFamily: 'Nunito', fontSize: 18 }}>{o.metin}</b>
                {asama && ogr && (
                  <div className="soluk kucuk">
                    {ogr.kademeli_program.asama + 1 === 3
                      ? 'Sınıfa katılım · diğer öğrencilerle eşleşme'
                      : 'Ders köprüsü · tanıdık arkadaşlarla uzman istasyonu'}
                  </div>
                )}
              </div>
            </div>
            <span className="kucuk"><b>Dayanak:</b> {o.dayanak}</span>
            {asama && <span className="soluk kucuk">Onaylamazsanız öğrenci tanıdık arkadaşlarıyla devam eder. Öğrenci önceki aşamaya her zaman dönebilir.</span>}
            <div className="satir" style={{ flexWrap: 'wrap' }}>
              <Dugme tur="mavi" ikon="tik" onClick={() => karar(o, 'uygula')}>{asama ? 'Onayla' : 'Uygula'}</Dugme>
              {asama && <Dugme tur="beyaz" onClick={() => setBekleyen((b) => [...b, o.id])}>Şimdilik bekle</Dugme>}
              <Dugme tur="sade" onClick={() => karar(o, 'yok_say')}>Yok say</Dugme>
            </div>
          </div>
        )
      })}
    </section>
  )
}

function Eslesmeler() {
  const [sonuc, setSonuc] = useState(null)
  const [kurallar, setKurallar] = useState(null)
  const [hata, setHata] = useState(null)
  const [adlar, setAdlar] = useState({})

  const eslestir = async () => {
    setHata(null)
    try {
      const [r, s] = await Promise.all([api.eslestir(), api.sinif()])
      setAdlar(Object.fromEntries(s.ogrenciler.map((o) => [o.id, o.ad])))
      setSonuc(r)
    } catch (e) {
      setHata(e.message)
    }
  }
  const kurallariGoster = async () => {
    if (kurallar) return setKurallar(null)
    try {
      setKurallar(await api.eslesmeKurallari())
    } catch (e) {
      setHata(e.message)
    }
  }

  return (
    <section className="kart">
      <div className="kart-ust">
        <h2>Eşleşmeler</h2>
        <div className="satir">
          <Dugme tur="sade" onClick={kurallariGoster}>{kurallar ? 'Kuralları gizle' : 'Kurallar'}</Dugme>
          <Dugme tur="mavi" ikon="kisiler" onClick={eslestir}>Sınıfı eşleştir</Dugme>
        </div>
      </div>
      <HataKutusu hata={hata} />
      {kurallar && (
        <ul className="liste-tik kucuk">
          {kurallar.kurallar.map((k) => <li key={k}><Ikon ad="tik" kalinlik={2.6} />{k}</li>)}
        </ul>
      )}
      {!sonuc && <p className="soluk kucuk">Açık ve güçlü adımlara göre ikilileri önerir. Tanıdık arkadaş kuralı korunur.</p>}
      {sonuc?.ciftler.map((c) => (
        <div key={c.ogrenci_a + c.ogrenci_b} className="cift">
          <Avatar ad={adlar[c.ogrenci_a]} boyut={40} />
          <Avatar ad={adlar[c.ogrenci_b]} boyut={40} />
          <div className="bosluk" style={{ minWidth: 220 }}>
            <b style={{ fontFamily: 'Nunito' }}>{adlar[c.ogrenci_a]} · {adlar[c.ogrenci_b]}</b>
            {c.kontrol_eden && <span className="soluk kucuk"> + {adlar[c.kontrol_eden]} (kontrol eden)</span>}
            <div className="soluk kucuk">{c.neden}</div>
          </div>
          <span className="etiket" style={{ background: c.oturum_tipi === 'isinma' ? 'var(--nane-zemin)' : 'var(--limon-zemin)' }}>
            {c.oturum_tipi === 'isinma' ? 'Isınma' : 'Uzman istasyonu'}{c.karsilikli ? ' · iki yönlü' : ''}
          </span>
        </div>
      ))}
      {sonuc?.eslesmeyen?.length > 0 && <p className="soluk kucuk">Eşleşmeyen: {sonuc.eslesmeyen.map((id) => adlar[id] || id).join(', ')}</p>}
    </section>
  )
}

function KademeliProgram({ sinif, yenile }) {
  const [acik, setAcik] = useState(null) // düzenlenen öğrenci
  const [taslak, setTaslak] = useState({ aktif: false, tanidik_akranlar: [] })
  const [hata, setHata] = useState(null)
  const ogrenciler = sinif.veri?.ogrenciler || []

  const duzenle = (o) => {
    setAcik(o.id)
    setTaslak({ aktif: o.kademeli_program.aktif, tanidik_akranlar: [...o.kademeli_program.tanidik_akranlar] })
    setHata(null)
  }
  const akranDegistir = (id) =>
    setTaslak((t) => {
      const var_ = t.tanidik_akranlar.includes(id)
      if (!var_ && t.tanidik_akranlar.length >= 3) return t
      return { ...t, tanidik_akranlar: var_ ? t.tanidik_akranlar.filter((x) => x !== id) : [...t.tanidik_akranlar, id] }
    })
  const kaydet = async () => {
    try {
      await api.tanidikAkranlar(acik, taslak.aktif, taslak.tanidik_akranlar)
      setAcik(null)
      yenile()
    } catch (e) {
      setHata(e.message)
    }
  }

  return (
    <section className="kart">
      <div className="kart-ust">
        <h2>Kademeli program ve tanıdık arkadaşlar</h2>
      </div>
      <p className="soluk kucuk">Programdaki öğrenci Aşama 1-2'de yalnızca tanıdık arkadaşlarıyla eşleşir. En fazla 3 arkadaş. Açılınca Aşama 0'dan başlar.</p>
      <div className="secim-listesi">
        {ogrenciler.map((o) => (
          <div key={o.id} className="sutun" style={{ gap: 8 }}>
            <div className="cift">
              <Avatar ad={o.ad} boyut={36} />
              <b style={{ fontFamily: 'Nunito' }} className="bosluk">{o.ad}</b>
              {o.kademeli_program.aktif ? (
                <span className="etiket" style={{ background: 'var(--lavanta-zemin)' }}>
                  Aşama {o.kademeli_program.asama} · {o.kademeli_program.tanidik_akranlar.map((p) => ogrenciler.find((x) => x.id === p)?.ad || p).join(', ') || 'arkadaş yok'}
                </span>
              ) : (
                <span className="soluk kucuk">Programda değil</span>
              )}
              <Dugme tur="sade" ikon="kalem" onClick={() => (acik === o.id ? setAcik(null) : duzenle(o))}>Düzenle</Dugme>
            </div>
            {acik === o.id && (
              <div className="kart" style={{ boxShadow: 'none', background: 'var(--mavi-zemin)', border: 'none', padding: 18 }}>
                <label className="satir">
                  <button type="button" role="switch" className="anahtar" aria-checked={taslak.aktif}
                    onClick={() => setTaslak((t) => ({ ...t, aktif: !t.aktif }))} aria-label="Kademeli program" />
                  Kademeli program {taslak.aktif ? 'açık' : 'kapalı'}
                </label>
                <span className="kucuk">Tanıdık arkadaşlar ({taslak.tanidik_akranlar.length}/3)</span>
                <div className="satir" style={{ flexWrap: 'wrap', gap: 8 }}>
                  {ogrenciler.filter((x) => x.id !== o.id).map((x) => (
                    <button key={x.id} type="button" className={`cip ${taslak.tanidik_akranlar.includes(x.id) ? 'secili' : ''}`}
                      aria-pressed={taslak.tanidik_akranlar.includes(x.id)} onClick={() => akranDegistir(x.id)}>
                      {x.ad}
                    </button>
                  ))}
                </div>
                <HataKutusu hata={hata} />
                <div className="satir">
                  <Dugme tur="mavi" onClick={kaydet}>Kaydet</Dugme>
                  <Dugme tur="sade" onClick={() => setAcik(null)}>Vazgeç</Dugme>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
