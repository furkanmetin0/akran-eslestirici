import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api'
import { Dugme, HataKutusu, SkorCipi, Yukleniyor } from '../bilesenler/Ortak'
import { CocukUst } from '../bilesenler/Ust'
import { ADIM_ADLARI, useOgrenci, useVeri } from '../yardimci'

// Kısa teşhis: tek ekranda tek soru, süre yok, yanlış puan götürmez.
export default function Teshis() {
  const { id } = useParams()
  const ogr = useOgrenci(id)
  const konu = useVeri(api.konu)
  const [sira, setSira] = useState(0)
  const [cevaplar, setCevaplar] = useState({})
  const [sonuc, setSonuc] = useState(null)
  const [hata, setHata] = useState(null)

  // Havuzdan her adım için 2 soru seçilir (kısa teşhis); her çözüşte farklı sorular gelir.
  const sorular = useMemo(() => {
    const hepsi = konu.veri?.sorular || []
    const adimlar = [...new Set(hepsi.map((q) => q.adim))]
    return adimlar.flatMap((a) => hepsi.filter((q) => q.adim === a).sort(() => Math.random() - 0.5).slice(0, 2))
  }, [konu.veri])
  const soru = sorular[sira]

  const bitir = async () => {
    setHata(null)
    try {
      setSonuc(await api.teshis(id, cevaplar))
    } catch (e) {
      setHata(e.message)
    }
  }

  return (
    <div className="sayfa">
      <CocukUst />
      <main className="cocuk-icerik" style={{ maxWidth: 860, margin: '0 auto', width: '100%' }}>
        {(konu.yukleniyor || ogr.yukleniyor) && <Yukleniyor />}
        <HataKutusu hata={konu.hata || hata} tekrar={konu.hata ? konu.yenile : undefined} />
        {sonuc ? (
          <section className="kutlama">
            <h2>Teşhisin hazır</h2>
            <p>Nerede güçlü olduğunu ve neye birlikte bakacağınızı bulduk.</p>
            <div className="sutun" style={{ width: '100%' }}>
              {Object.entries(ADIM_ADLARI).map(([m, ad]) => (
                <div key={m} className="satir" style={{ justifyContent: 'space-between' }}>
                  <span><b>{m}</b> {ad}</span>
                  <SkorCipi skor={sonuc.skorlar[m]} />
                </div>
              ))}
            </div>
            <Link className="dugme dugme-koyu" to={`/ogrenci/${id}`}>Panelime dön</Link>
          </section>
        ) : soru ? (
          <section className="kart" style={{ gap: 20 }}>
            <div className="kart-ust">
              <span className="etiket" style={{ background: 'var(--mavi-zemin)' }}>Soru {sira + 1} / {sorular.length} · {soru.adim}</span>
              <span className="soluk kucuk">Süre yok · Yanlış cevap puan götürmez</span>
            </div>
            <h2 style={{ fontSize: 28 }}>{soru.soru}</h2>
            {soru.model && <KesirModeli {...soru.model} />}
            <div className="secenekler" role="radiogroup">
              {soru.secenekler.map((s, i) => (
                <button key={s} type="button" role="radio" aria-checked={cevaplar[soru.id] === i}
                  className={`secenek ${cevaplar[soru.id] === i ? 'secili' : ''}`}
                  onClick={() => setCevaplar((c) => ({ ...c, [soru.id]: i }))}>
                  <span className="harf">{'ABC'[i]}</span>{s}
                </button>
              ))}
            </div>
            <div className="satir" style={{ justifyContent: 'space-between' }}>
              <Dugme tur="sade" ikon="geri" disabled={sira === 0} onClick={() => setSira(sira - 1)}>Geri</Dugme>
              {sira < sorular.length - 1 ? (
                <Dugme tur="mavi" ikon="ok" onClick={() => setSira(sira + 1)}>{cevaplar[soru.id] === undefined ? 'Atla' : 'Sonraki'}</Dugme>
              ) : (
                <Dugme ikon="tik" onClick={bitir}>Bitir</Dugme>
              )}
            </div>
          </section>
        ) : null}
      </main>
    </div>
  )
}

// Soru modeli: daire (pasta) ya da şerit, boyalı parçalarla.
function KesirModeli({ tip, parca, boyali }) {
  if (tip === 'daire') {
    const r = 70
    const dilimler = Array.from({ length: parca }, (_, i) => {
      const a1 = (i / parca) * 2 * Math.PI - Math.PI / 2
      const a2 = ((i + 1) / parca) * 2 * Math.PI - Math.PI / 2
      const p = (a) => `${80 + r * Math.cos(a)} ${80 + r * Math.sin(a)}`
      return <path key={i} d={`M80 80 L${p(a1)} A${r} ${r} 0 0 1 ${p(a2)} Z`} fill={i < boyali ? '#A9D3F2' : '#fff'} stroke="#2B3A55" strokeWidth="2" />
    })
    return <svg width="160" height="160" role="img" aria-label={`${parca} parçalı daire, ${boyali} parçası boyalı`}>{dilimler}</svg>
  }
  const g = 60
  return (
    <svg width={g * parca + 4} height="64" role="img" aria-label={`${parca} parçalı şerit, ${boyali} parçası boyalı`}>
      {Array.from({ length: parca }, (_, i) => (
        <rect key={i} x={2 + i * g} y="2" width={g} height="60" fill={i < boyali ? '#A9D3F2' : '#fff'} stroke="#2B3A55" strokeWidth="2" />
      ))}
    </svg>
  )
}
