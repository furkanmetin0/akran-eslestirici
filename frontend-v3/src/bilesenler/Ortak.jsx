import { Link } from 'react-router-dom'
import Ikon from './Ikon'
import { cizim } from '../yardimci'

export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="KöprüAçık ana sayfa">
      <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
        <rect width="44" height="44" rx="14" fill="#DCD3F5" />
        <path d="M8 30c4-11 24-11 28 0" fill="none" stroke="#2F6FA8" strokeWidth="4" strokeLinecap="round" />
        <circle cx="12" cy="31" r="4" fill="#62B48C" />
        <circle cx="32" cy="31" r="4" fill="#E08A62" />
      </svg>
      <span>KöprüAçık</span>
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
