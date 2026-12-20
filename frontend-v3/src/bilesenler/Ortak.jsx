import { Link } from 'react-router-dom'
import Ikon from './Ikon'
import { cizim } from '../yardimci'

// Logo: renkli "Akranet" yazısı. Renkler ekibin seçtiği paletten (turkuaz, fuşya, mavi, mor,
// turuncu, mercan, gül), açık zeminde okunur olacak kadar koyulaştırıldı. Sade modda tek renk.
const LOGO_RENK = ['#409599', '#F03F71', '#3B93B4', '#6C54BB', '#BF7A1F', '#E16259', '#C4546F']
export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="Akranet ana sayfa">
      <span className="logo-yazi" aria-hidden="true">
        {[...'Akranet'].map((h, i) => (
          <span key={i} style={{ '--harf': LOGO_RENK[i] }}>{h}</span>
        ))}
      </span>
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
