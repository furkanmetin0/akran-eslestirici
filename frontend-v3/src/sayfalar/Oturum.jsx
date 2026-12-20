import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api'
import { useAyarlar } from '../Ayarlar'
import Ikon from '../bilesenler/Ikon'
import { Avatar, Dugme, HataKutusu, Yukleniyor } from '../bilesenler/Ortak'
import { CocukUst } from '../bilesenler/Ust'
import { ADIM_ADLARI, TEMA_GORSELI, ek, useOgrenci, useVeri } from '../yardimci'

const HARFLER = 'ABCDEFGH'

// 05 Isınma oyunu (Yarım harita) ve Kesir istasyonu (uzman istasyonu).
// Durum backend'de; ekran saniyede bir yoklar, iki panel aynı oturumu görür.
export default function Oturum() {
  const { oid, ogrenci: ben } = useParams()
  const benimOgr = useOgrenci(ben)
  const sinif = useVeri(api.sinif)
  const oturum = useVeri(() => api.oturum(oid, ben), [oid, ben], 1000)
  const [hata, setHata] = useState(null)
  const { molaIsleyici, mola: benMoladayim } = useAyarlar()

  // Üstteki Mola düğmesi bu oturuma mola/devam hamlesi gönderir.
  useEffect(() => {
    molaIsleyici.current = (tur) => api.hamle(oid, ben, tur).then(oturum.yenile).catch(() => {})
    return () => { molaIsleyici.current = null }
  }, [oid, ben]) // eslint-disable-line react-hooks/exhaustive-deps

  const o = oturum.veri
  const adlar = Object.fromEntries((sinif.veri?.ogrenciler || []).map((x) => [x.id, x.ad]))
  const ad = (id) => adlar[id] || id

  const hamle = async (tur, deger) => {
    setHata(null)
    try {
      const yeni = await api.hamle(oid, ben, tur, deger)
      oturum.setVeri((eski) => ({ ...yeni, benim_ipuclarim: eski?.benim_ipuclarim }))
    } catch (e) {
      setHata(e.message)
    }
  }

  if (!o) {
    return (
      <Kabuk>
        {oturum.yukleniyor ? <Yukleniyor /> : <HataKutusu hata={oturum.hata} tekrar={oturum.yenile} />}
      </Kabuk>
    )
  }

  const es = o.ogrenciler.find((x) => x !== ben)
  const benimSiram = o.sira === ben
  const ust = { o, ben, es, ad, benimSiram }

  return (
    <Kabuk ust={<OturumUstu {...ust} />}>
      <HataKutusu hata={hata} />
      {o.mola && o.mola !== ben && (
        <div className="durum-kutusu bilgi" role="status">
          <span><Ikon ad="mola" boyut={18} /> Arkadaşın kısa bir mola verdi. Hazır olunca devam edeceksiniz.</span>
        </div>
      )}
      {o.mola === ben && !benMoladayim && (
        <div className="durum-kutusu" role="status">
          <span>Moladasın.</span>
          <Dugme tur="nane" onClick={() => hamle('devam')}>Devam et</Dugme>
        </div>
      )}
      {o.bitti ? (
        <Bitis {...ust} ozel={!!benimOgr.veri?.kademeli_program?.aktif} />
      ) : o.tip === 'isinma' ? (
        <Isinma {...ust} hamle={hamle} />
      ) : (
        <UzmanIstasyonu {...ust} hamle={hamle} />
      )}
      <p className="soluk kucuk">
        Arkadaşının ekranı: <Link to={`/oturum/${oid}/${es}`} target="_blank">{ad(es)} olarak aç</Link> (demo için ikinci sekme)
      </p>
    </Kabuk>
  )
}

function Kabuk({ ust, children }) {
  return (
    <div className="sayfa">
      <CocukUst altKisim={ust} />
      <main className="cocuk-icerik">{children}</main>
    </div>
  )
}

function OturumUstu({ o, ben, es, ad, benimSiram }) {
  const esEkrani = `/oturum/${o.id}/${o.sira}`
  const toplam = 3
  const adim = o.bitti ? toplam : Math.min(o.adim_no, toplam)
  const asamaAdi = o.tip === 'isinma' ? (adim === 1 ? 'İpucu paylaşma' : adim === 2 ? 'Konuşma' : 'Birlikte seçme') : 'Anlat ve dinle'
  return (
    <div className="ilerleme-ust">
      <div className="uc-parca" aria-hidden="true">
        {Array.from({ length: toplam }, (_, i) => (
          <span key={i} className={i + 1 < adim || o.bitti ? 'dolu' : i + 1 === adim ? 'simdi' : ''} />
        ))}
      </div>
      <div className="satir kucuk" style={{ justifyContent: 'flex-end' }}>
        <b>Adım {adim} / {toplam}</b><span className="soluk">· {asamaAdi} · Süre baskısı yok</span>
      </div>
      {!o.bitti && (
        <div className={`sira-bandi ${benimSiram ? '' : 'bekle'}`} role="status" aria-live="polite">
          <Avatar ad={ad(benimSiram ? ben : o.sira)} boyut={52} />
          <div className="bosluk">
            <b>{benimSiram ? 'Sıra sende' : `Sıra ${ek.de(ad(o.sira))}`}</b>
            <span>
              {benimSiram
                ? o.tip === 'isinma'
                  ? `Bir ipucunu paylaş ya da sırayı ${ek.e(ad(es))} ver.`
                  : o.odak?.anlatan === ben ? 'Anlatımını yaz, sonra sırayı ver.' : 'Soru sor ya da anladığını göster.'
                : `${ad(o.sira)} oynuyor. Bu sırada hazır cümle gönderebilir ve cevabı seçebilirsin.`}
            </span>
          </div>
          {benimSiram ? (
            <span className="satir kucuk" style={{ opacity: 0.6 }}><Avatar ad={ad(es)} boyut={40} />{ad(es)} bekliyor</span>
          ) : (
            <Link to={esEkrani} target="_blank" className="dugme dugme-beyaz ikincil" title="Demo: arkadaşın başka bir cihazda değilse onun ekranını yeni sekmede açar">
              {ek.in(ad(o.sira))} ekranını aç
            </Link>
          )}
        </div>
      )}
    </div>
  )
}

function Konusma({ o, ben, ad, hamle, benimSiram, es }) {
  const kutu = useRef(null)
  useEffect(() => {
    kutu.current?.scrollTo({ top: kutu.current.scrollHeight })
  }, [o.paylasilan.length])
  const cumleler = o.oyun?.hazir_cumleler || o.kart?.hazir_cumleler || []
  return (
    <section className="kart sade-son">
      <h2>Konuşma</h2>
      <div className="konusma" ref={kutu} aria-live="polite">
        {o.paylasilan.length === 0 && <p className="soluk kucuk">Henüz kimse yazmadı. İlk ipucu ya da cümle burada görünür.</p>}
        {o.paylasilan.map((m, i) => (
          <div key={i} className={`mesaj ${m.ogrenci === ben ? 'ben' : ''}`}>
            <Avatar ad={ad(m.ogrenci)} boyut={40} />
            <div className="mesaj-balon"><b style={{ fontFamily: 'Nunito' }}>{m.ogrenci === ben ? 'Sen' : ad(m.ogrenci)}</b><br />{m.metin}</div>
          </div>
        ))}
      </div>
      <div className="sutun" style={{ gap: 8 }}>
        <span className="soluk kucuk">Hazır cümleler</span>
        <div className="satir" style={{ flexWrap: 'wrap', gap: 8 }}>
          {cumleler.map((c) => (
            <button key={c} type="button" className="cip" disabled={!!o.mola} onClick={() => hamle('hazir_cumle', c)}>{c}</button>
          ))}
        </div>
      </div>
      <Dugme tur="cizgi" ikon="ok" disabled={!benimSiram || !!o.mola} onClick={() => hamle('sira_gec')} style={{ alignSelf: 'flex-start' }}>
        Sırayı {ek.e(ad(es))} ver
      </Dugme>
      {!benimSiram && <span className="soluk kucuk">Sırayı yalnızca sırası olan verebilir. Şu an sıra {ek.de(ad(o.sira))}.</span>}
    </section>
  )
}

function Secenekler({ secenekler, o, hamle, aktif }) {
  const [secim, setSecim] = useState(null)
  const sonuc = o.anlama_kontrolu
  return (
    <div className="secenekler" role="radiogroup">
      {secenekler.map((s, i) => {
        const dogru = sonuc?.dogru_mu && sonuc.cevap === i
        return (
          <button key={s} type="button" role="radio" aria-checked={secim === i}
            className={`secenek ${dogru ? 'dogru' : secim === i ? 'secili' : ''}`}
            disabled={!aktif || !!o.mola}
            onClick={() => { setSecim(i); hamle('anlama_kontrolu', i) }}>
            <span className="harf">{dogru ? <Ikon ad="tik" boyut={16} kalinlik={3} /> : HARFLER[i]}</span>
            {s}
          </button>
        )
      })}
    </div>
  )
}

function Isinma({ o, ben, es, ad, benimSiram, hamle }) {
  const paylasilanlar = new Set(o.paylasilan.filter((p) => p.ogrenci === ben).map((p) => p.metin))
  return (
    <div className="iki-sutun" style={{ gridTemplateColumns: '1fr 1fr' }}>
      <div className="sutun" style={{ gap: 24 }}>
        <section className="oyun-gorsel kart" style={{ padding: 0, gap: 0 }}>
          <img src={TEMA_GORSELI[o.oyun.tema] || TEMA_GORSELI.trenler} alt="Oyun haritası çizimi" className="suslu" />
          <div className="oyun-gorsel-alt">
            <span className="kucuk soluk">{o.oyun.ad}</span>
            <h2 style={{ fontSize: 26 }}>{o.oyun.hedef}</h2>
          </div>
        </section>
        <section className="kart">
          <h2>Benim ipuçlarım</h2>
          {(o.benim_ipuclarim || []).map((ip) => {
            const paylasildi = paylasilanlar.has(ip.metin)
            return (
              <div key={ip.id} className={`ipucu ${paylasildi ? 'paylasildi' : ''}`}>
                <span>{ip.metin}</span>
                {paylasildi ? (
                  <span className="satir kucuk" style={{ color: '#2E7D5B', gap: 6, fontWeight: 600 }}><Ikon ad="tik" boyut={16} />Paylaşıldı</span>
                ) : (
                  <Dugme tur="mavi" disabled={!benimSiram || !!o.mola} onClick={() => hamle('ipucu_paylas', ip.id)}>Paylaş</Dugme>
                )}
              </div>
            )
          })}
          <p className="soluk kucuk">{ek.in(ad(es))} ipuçları onun ekranında. Birleştirince istasyon bulunur.</p>
        </section>
      </div>
      <div className="sutun" style={{ gap: 24 }}>
        <Konusma o={o} ben={ben} ad={ad} hamle={hamle} benimSiram={benimSiram} es={es} />
        <section className="kart">
          <h2>Birlikte seçin</h2>
          <p className="soluk kucuk">Yanlış seçim puan götürmez. Tekrar denersiniz.</p>
          <BilinenIpuclari o={o} ben={ben} ad={ad} es={es} />
          {o.ipucu_acildi && (
            <div className="not-kutusu" role="status">
              <b>Bu değilmiş, sorun yok. Yeni ipucu:</b> {o.oyun.ek_ipucu || 'İpuçlarını bir daha birlikte okuyun.'}
            </div>
          )}
          <Secenekler secenekler={o.oyun.secenekler} o={o} hamle={hamle} aktif />
        </section>
      </div>
    </div>
  )
}

// Elimizdeki ipuçları: paylaşılanlar + benim henüz paylaşmadıklarım. Cevap hepsine uyan tek seçenektir.
function BilinenIpuclari({ o, ben, ad, es }) {
  const paylasilan = o.paylasilan.filter((p) => !(o.oyun.hazir_cumleler || []).includes(p.metin))
  const benimMetinler = new Set(paylasilan.filter((p) => p.ogrenci === ben).map((p) => p.metin))
  const paylasilmamis = (o.benim_ipuclarim || []).filter((ip) => !benimMetinler.has(ip.metin))
  const esPaylasti = paylasilan.some((p) => p.ogrenci === es)
  return (
    <div className="kopru-karti-bolum" style={{ background: 'var(--mavi-zemin)' }}>
      <b>Bildiklerimiz</b>
      <ul className="liste-tik kucuk">
        {paylasilan.map((p, i) => <li key={i}><Ikon ad="tik" kalinlik={2.6} />{p.metin} <span className="soluk">({p.ogrenci === ben ? 'sen' : ad(p.ogrenci)})</span></li>)}
        {paylasilmamis.map((ip) => <li key={ip.id} className="soluk"><Ikon ad="arti" kalinlik={2.6} />{ip.metin} (sende, henüz paylaşılmadı)</li>)}
      </ul>
      <span className="soluk kucuk">
        {esPaylasti
          ? 'Cevap, buradaki ipuçlarının hepsine uyan tek seçenektir.'
          : `Senin ipuçların tek başına birkaç seçeneğe uyar. ${ek.in(ad(es))} ipuçları gelince tek cevap kalır.`}
      </span>
    </div>
  )
}

function UzmanIstasyonu({ o, ben, es, ad, benimSiram, hamle }) {
  const anlatanBen = o.odak.anlatan === ben
  const [metin, setMetin] = useState('')
  const kart = o.kart
  const adimAdi = ADIM_ADLARI[o.odak.adim]
  return (
    <div className="iki-sutun" style={{ gridTemplateColumns: '1fr 1fr' }}>
      <div className="sutun" style={{ gap: 24 }}>
        <section className="kart" style={{ background: 'var(--limon-zemin)' }}>
          <span className="etiket">Kesir İstasyonu · {o.odak.adim} {adimAdi}</span>
          <h2 style={{ fontSize: 28 }}>
            {anlatanBen ? `Sen anlatıyorsun, ${ad(es)} dinliyor.` : `${ad(o.odak.anlatan)} anlatıyor, sen dinliyorsun.`}
          </h2>
          <p className="soluk kucuk">Köprü kartı {o.kart_kaynagi === 'llm' ? 'yapay zekâ ile hazırlandı' : 'hazır karttan geldi'} · cevabı söylemez</p>
        </section>
        <section className="kart">
          <h2>Köprü kartı</h2>
          {kart.diyalog.filter((d) => (d.kim === 'anlatan') === anlatanBen).map((d, i) => (
            <div key={i} className="kopru-karti-bolum" style={{ background: anlatanBen ? 'var(--nane-zemin)' : 'var(--seftali-zemin)' }}>{d.metin}</div>
          ))}
          <div className="kopru-karti-bolum" style={{ background: 'var(--limon-zemin)' }}>
            <b>Ortak mini görev</b>
            <span>{kart.ortak_gorev.soru}</span>
            <span className="soluk kucuk">{kart.ortak_gorev.secenekler.join(' · ')}</span>
          </div>
          <p className="soluk kucuk">{kart.akran_ipucu}</p>
        </section>
      </div>
      <div className="sutun" style={{ gap: 24 }}>
        {anlatanBen ? (
          <section className="kart">
            <h2>Senin anlatımın</h2>
            {o.aciklama && <div className="mesaj-balon" style={{ maxWidth: 'none', background: 'var(--lavanta)' }}>{o.aciklama}</div>}
            <textarea className="metin-alani" value={metin} onChange={(e) => setMetin(e.target.value)}
              placeholder={`${adimAdi} adımını kendi cümlelerinle anlat.`} disabled={!benimSiram} />
            <div className="satir" style={{ flexWrap: 'wrap' }}>
              <Dugme tur="mavi" disabled={!benimSiram || !metin.trim() || !!o.mola}
                onClick={() => { hamle('aciklama', metin.trim()); setMetin('') }}>Anlatımı gönder</Dugme>
              <span className="soluk kucuk">Gönderince sıra {ek.e(ad(es))} geçer.</span>
            </div>
          </section>
        ) : (
          <section className="kart">
            <h2>{ek.in(ad(o.odak.anlatan))} anlatımı</h2>
            {o.aciklama
              ? <div className="mesaj-balon" style={{ maxWidth: 'none' }}>{o.aciklama}</div>
              : <p className="soluk">{ad(o.odak.anlatan)} yazıyor. Acele yok.</p>}
          </section>
        )}
        <Konusma o={o} ben={ben} ad={ad} hamle={hamle} benimSiram={benimSiram} es={es} />
        <section className="kart">
          <h2>Anlama kontrolü</h2>
          <p>{kart.anlama_kontrolu.soru}</p>
          {!anlatanBen && !o.aciklama && <p className="soluk kucuk">İstersen önce {ek.in(ad(o.odak.anlatan))} anlatımını bekle. Hazırsan şimdi de seçebilirsin.</p>}
          {anlatanBen && <p className="soluk kucuk">Bu soruyu {ad(es)} cevaplar. Sen izle.</p>}
          <AdimIpuclari o={o} hamle={hamle} ogrenenBen={!anlatanBen} />
          <Secenekler secenekler={kart.anlama_kontrolu.secenekler} o={o} hamle={hamle} aktif={!anlatanBen} />
        </section>
      </div>
    </div>
  )
}

// Takılınca açılan ipuçları: her biri bir öncekinden biraz daha yol gösterir, cevabı söylemez.
const EN_COK_IPUCU = 4
function AdimIpuclari({ o, hamle, ogrenenBen }) {
  const [bekliyor, setBekliyor] = useState(false)
  const ipuclari = o.adim_ipuclari || []
  const iste = async () => {
    setBekliyor(true)
    await hamle('ipucu_iste')
    setBekliyor(false)
  }
  return (
    <>
      {ipuclari.length > 0 && (
        <div className="not-kutusu" role="status" aria-live="polite">
          {o.anlama_kontrolu && !o.anlama_kontrolu.dogru_mu && <b style={{ display: 'block' }}>Bu değilmiş, sorun yok. Bir ipucu:</b>}
          <ol style={{ margin: '6px 0 0', paddingLeft: 20 }}>
            {ipuclari.map((ip, i) => <li key={i}>{ip.metin}</li>)}
          </ol>
          {ipuclari.some((ip) => ip.kaynak === 'llm') && <span className="soluk kucuk">İpuçları yapay zekâ ile hazırlandı · cevabı söylemez</span>}
        </div>
      )}
      {ogrenenBen && !o.bitti && ipuclari.length < EN_COK_IPUCU && (
        <div className="satir" style={{ flexWrap: 'wrap' }}>
          <Dugme tur="cizgi" disabled={bekliyor || !!o.mola} onClick={iste}>
            {bekliyor ? 'İpucu hazırlanıyor...' : ipuclari.length ? 'Bir ipucu daha' : 'Bir ipucu ver'}
          </Dugme>
          <span className="soluk kucuk">İpucu istemek puan götürmez.</span>
        </div>
      )}
    </>
  )
}

function Bitis({ o, ben, ad, ozel }) {
  const s = o.skor_degisimi
  const geri = ozel ? `/ozel/${ben}` : `/ogrenci/${ben}`
  return (
    <section className="kutlama" role="status">
      <span className="etiket" style={{ background: 'var(--nane)' }}><Ikon ad="tik" boyut={16} /> Tamamlandı</span>
      {o.tip === 'isinma' ? (
        <>
          <h2>İstasyonu birlikte buldunuz</h2>
          <p>Haritanda yeni bir durak açıldı. Güzel bir iş birliğiydi.</p>
        </>
      ) : (
        <>
          <h2>Köprüye bir taş eklendi</h2>
          {s && <p>{ad(s.ogrenci)} {s.adim} adımında ilerledi: {s.eski.toFixed(2)} → {s.yeni.toFixed(2)}</p>}
          <p className="soluk">Sınıf köprüsü: {o.sinif_koprusu.tas} / {o.sinif_koprusu.hedef} taş</p>
        </>
      )}
      <div className="satir" style={{ flexWrap: 'wrap' }}>
        <Link className="dugme dugme-koyu" to={geri}>Panelime dön</Link>
      </div>
    </section>
  )
}
