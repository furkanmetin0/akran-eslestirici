import { Link } from 'react-router-dom'
import Ikon from './Ikon'
import { cizim } from '../yardimci'

// Logo: "Akranet" harfleri birbirine kenetlenen renkli parçalarda; yazı hem ad hem simge.
// Renkler ekibin paletinden (turkuaz, fuşya, mavi, mor, turuncu, mercan, gül), beyaz harf
// okunur kalacak kadar koyu. Sade modda bütün parçalar tek renk (CSS: .logo-parca).
const LOGO_RENK = ['#409599', '#F03F71', '#3B93B4', '#6C54BB', '#BF7A1F', '#E16259', '#C4546F']
const P_G = 42 // parça genişliği
const P_Y = 42 // parça yüksekliği
const T_R = 5.5 // tırnak yarıçapı
const T_B = 3.5 // tırnak boynu (yarım)

// Sağ kenarda dışarı taşan tırnak, sol kenarda içeri giren yuva: komşu parçalar tam oturur.
function parcaYolu(i, son) {
  const x = i * P_G
  const x2 = x + P_G
  const m = P_Y / 2
  const sag = son
    ? `L ${x2} ${P_Y}`
    : `L ${x2} ${m - T_B} A ${T_R} ${T_R} 0 1 1 ${x2} ${m + T_B} L ${x2} ${P_Y}`
  const sol = i === 0 ? `L ${x} 0` : `L ${x} ${m + T_B} A ${T_R} ${T_R} 0 1 0 ${x} ${m - T_B} L ${x} 0`
  return `M ${x} 0 L ${x2} 0 ${sag} L ${x} ${P_Y} ${sol} Z`
}

export function Logo() {
  const harfler = [...'Akranet']
  const g = harfler.length * P_G
  return (
    <Link to="/" className="logo" aria-label="Akranet ana sayfa">
      <svg className="logo-yazi" viewBox={`-2 -2 ${g + 4} ${P_Y + 4}`} height="40" aria-hidden="true">
        <defs>
          <clipPath id="logo-kose"><rect x="0" y="0" width={g} height={P_Y} rx="10" /></clipPath>
        </defs>
        <g clipPath="url(#logo-kose)">
          {harfler.map((h, i) => (
            <path key={i} className="logo-parca" d={parcaYolu(i, i === harfler.length - 1)}
              style={{ '--parca': LOGO_RENK[i] }} />
          ))}
        </g>
        {harfler.map((h, i) => (
          <text key={i} x={i * P_G + P_G / 2 + (i === 0 ? 0 : 5)} y={P_Y / 2} className="logo-harf">{h}</text>
        ))}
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
