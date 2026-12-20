import { useId } from 'react'
import { Link } from 'react-router-dom'
import Ikon from './Ikon'
import { cizim } from '../yardimci'

// Logo: "Akranet" yazısı; harflerin içi küçük, kenetlenen renkli yapboz parçalarıyla dolu.
// Beş renk, sitenin kendi paletinden: menü simgelerindeki nane, lavanta, mavi ve şeftalinin
// koyu tonları ile "Giriş yap" düğmesinin laciverdi. Hem krem hem şeftali zeminde okunur.
// Komşu parçalar hiç aynı renk olmaz. Sade modda dolgu tek renk (CSS: .logo-dolgu).
export const LOGO_RENK = ['#2E8B67', '#6A58C0', '#2F6FA8', '#B8603A', '#2B3A55']
const PARCA = 7 // bir yapboz parçasının kenarı (px, logo ölçeğinde)
const SUTUN = 5 // renk sırası 5'te bir tekrarlar; karo da 5 x 5
const SATIR = 5

// Desen karosu: SUTUN x SATIR parça. Her parça sağ ve alt komşusuna kendi renginde bir
// tırnakla girer; karonun kenarındaki tırnaklar karşı kenarda tekrar çizilir, desen dikişsiz akar.
function yapbozKarosu() {
  const renk = (x, y) => LOGO_RENK[(2 * x + 3 * y) % 5] // yatay komşu +2, dikey +3: hep farklı
  const r = PARCA * 0.24
  const kareler = []
  const tirnaklar = []
  for (let y = 0; y < SATIR; y++) {
    for (let x = 0; x < SUTUN; x++) {
      const px = x * PARCA
      const py = y * PARCA
      const c = renk(x, y)
      kareler.push(<rect key={`k${x}-${y}`} x={px} y={py} width={PARCA} height={PARCA} fill={c} />)
      const sag = (x + y) % 2 === 0 // tırnak yönü parçadan parçaya değişir
      const noktalar = sag
        ? [[px + PARCA, py + PARCA / 2]]
        : [[px + PARCA / 2, py + PARCA]]
      for (const [cx, cy] of noktalar) {
        for (const [dx, dy] of [[0, 0], [cx >= SUTUN * PARCA ? -SUTUN * PARCA : 0, cy >= SATIR * PARCA ? -SATIR * PARCA : 0]]) {
          tirnaklar.push(<circle key={`t${x}-${y}-${dx}-${dy}`} cx={cx + dx} cy={cy + dy} r={r} fill={c} />)
        }
      }
    }
  }
  return [...kareler, ...tirnaklar]
}
const KARO = yapbozKarosu()

export function Logo() {
  const id = useId().replace(/:/g, '')
  return (
    <Link to="/" className="logo" aria-label="Akranet ana sayfa">
      <svg className="logo-yazi" viewBox="0 0 172 44" aria-hidden="true">
        <defs>
          <pattern id={`yapboz${id}`} width={SUTUN * PARCA} height={SATIR * PARCA} patternUnits="userSpaceOnUse">
            {KARO}
          </pattern>
        </defs>
        <text x="2" y="35" textLength="168" lengthAdjust="spacingAndGlyphs" className="logo-dolgu"
          style={{ '--dolgu': `url(#yapboz${id})` }}>Akranet</text>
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
