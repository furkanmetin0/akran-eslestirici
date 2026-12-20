import { useId } from 'react'
import { Link } from 'react-router-dom'
import Ikon from './Ikon'
import { cizim } from '../yardimci'

// Logo: "Akranet" yazısı; bütün harflerin içi kenetlenen yapboz parçalarıyla dolu.
// Parçalar ana sayfadaki çocukların kurduğu yapboz köprüsünün pastel renklerinde (lila, somon,
// mavi, sarı, nane); komşu parçalar hiç aynı renk olmaz. Harfin lacivert kenarı pastel
// parçaları şeftali zeminde de belirgin tutar. Sade modda tüm yazı tek renk (CSS: .logo-desen).
// Diğer tarzlar: 'tek-harf' (yalnızca "A" desenli, gerisi lacivert), 'iri-parca' (koyu, iri parçalar).
const LOGO_TARZ = 'tum-harfler'
const TARZLAR = {
  'tum-harfler': { renkler: ['#C9AAE8', '#FCAF95', '#95C1EE', '#FEDC79', '#A8D3B0'], parca: 8 },
  'tek-harf': { renkler: ['#C9AAE8', '#FCAF95', '#95C1EE', '#FEDC79', '#A8D3B0'], parca: 8 },
  'iri-parca': { renkler: ['#2B3A55', '#2F6FA8', '#5B4BA8'], parca: 13 },
}
const { renkler: LOGO_RENK, parca: PARCA } = TARZLAR[LOGO_TARZ]
const N = LOGO_RENK.length // karo N x N parça; renk sırası da N'de bir tekrarlar

// Her parça sağ ya da alt komşusuna kendi renginde bir tırnakla girer; karonun kenarındaki
// tırnaklar karşı kenarda tekrar çizilir, desen dikişsiz akar.
function yapbozKarosu() {
  const renk = (x, y) => LOGO_RENK[(x + 2 * y) % N] // yatay komşu +1, dikey +2: hep farklı
  const r = PARCA * 0.24
  const W = N * PARCA
  const kareler = []
  const tirnaklar = []
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const px = x * PARCA
      const py = y * PARCA
      const c = renk(x, y)
      kareler.push(<rect key={`k${x}-${y}`} x={px} y={py} width={PARCA} height={PARCA} fill={c} />)
      const [cx, cy] = (x + y) % 2 === 0 ? [px + PARCA, py + PARCA / 2] : [px + PARCA / 2, py + PARCA]
      tirnaklar.push(<circle key={`t${x}-${y}`} cx={cx} cy={cy} r={r} fill={c} />)
      if (cx >= W || cy >= W) {
        tirnaklar.push(<circle key={`s${x}-${y}`} cx={cx >= W ? cx - W : cx} cy={cy >= W ? cy - W : cy} r={r} fill={c} />)
      }
    }
  }
  return [...kareler, ...tirnaklar]
}
const KARO = yapbozKarosu()

export function Logo() {
  const id = useId().replace(/:/g, '')
  const desen = { '--dolgu': `url(#yapboz${id})` }
  return (
    <Link to="/" className="logo" aria-label="Akranet ana sayfa">
      <svg className="logo-yazi" viewBox="0 0 172 44" aria-hidden="true">
        <defs>
          <pattern id={`yapboz${id}`} width={N * PARCA} height={N * PARCA} patternUnits="userSpaceOnUse">
            {KARO}
          </pattern>
        </defs>
        {LOGO_TARZ === 'tek-harf' ? (
          <text x="2" y="35" textLength="168" lengthAdjust="spacingAndGlyphs" className="logo-duz">
            <tspan className="logo-desen" style={desen}>A</tspan>kranet
          </text>
        ) : (
          <text x="2" y="35" textLength="168" lengthAdjust="spacingAndGlyphs" className="logo-duz logo-desen"
            style={desen}>Akranet</text>
        )}
      </svg>
    </Link>
  )
}

const AVATAR_RENK = ['#D5E8F7', '#C8EBD9', '#FFE0CF', '#DCD3F5', '#FFF1B8']
export function Avatar({ ad = '?', boyut = 44, soluk }) {
  const src = cizim(ad)
  const st = { width: boyut, height: boyut, opacity: soluk ? 0.5 : 1 }
  if (src) return <img className="avatar" src={src} alt={`${ad} çizimi`} style={st} />
  const renk = AVATAR_RENK[[...ad].reduce((t, c) => t + c.charCodeAt(0), 0) % AVATAR_RENK.length]
  return (
    <span className="avatar avatar-harf" style={{ ...st, background: renk, fontSize: boyut * 0.42 }} aria-label={ad}>
      {ad[0]}
    </span>
  )
}

export function Dugme({ children, tur = 'koyu', ikon, buyuk, className = '', ...rest }) {
  return (
    <button type="button" className={`dugme dugme-${tur} ${buyuk ? 'dugme-buyuk' : ''} ${className}`} {...rest}>
      {children}
      {ikon && <Ikon ad={ikon} />}
    </button>
  )
}

export function Yukleniyor({ metin = 'Yükleniyor…' }) {
  return <div className="durum-kutusu" role="status">{metin}</div>
}

// Kırmızı yok: hata sakin bir bilgi kutusu olarak gösterilir.
export function HataKutusu({ hata, tekrar }) {
  if (!hata) return null
  return (
    <div className="durum-kutusu bilgi" role="alert">
      <span>{hata}</span>
      {tekrar && <Dugme tur="cizgi" onClick={tekrar} ikon="yenile">Tekrar dene</Dugme>}
    </div>
  )
}

export function Etiket({ children, renk }) {
  return <span className="etiket" style={renk ? { background: renk } : undefined}>{children}</span>
}

export function SkorCipi({ skor }) {
  const d = skor >= 0.75 ? ['guclu', 'Güçlü', 'tik'] : skor < 0.5 ? ['acik', 'Açık', 'arti'] : ['gelisiyor', 'Gelişiyor', 'ok']
  return (
    <span className={`skor-cip ${d[0]}`} title={`Skor ${skor}`}>
      <Ikon ad={d[2]} boyut={14} kalinlik={2.6} />
      {d[1]}
    </span>
  )
}
