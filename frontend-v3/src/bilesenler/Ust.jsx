import { Link, NavLink } from 'react-router-dom'
import { useAyarlar } from '../Ayarlar'
import Ikon from './Ikon'
import { Logo } from './Ortak'

function SadeModDugmesi() {
  const { sadeMod, setSadeMod } = useAyarlar()
  return (
    <button type="button" className={`arac-dugme ${sadeMod ? 'secili' : ''}`} aria-pressed={sadeMod}
      aria-label={sadeMod ? 'Sade mod açık' : 'Sade mod'} onClick={() => setSadeMod(!sadeMod)}>
      <Ikon ad="goz" boyut={18} />
      {/* Dar ekranda yalnızca "Sade mod" yazar (açık olduğu çerçeve renginden anlaşılır);
          çok dar ekranda site üst çubuğunda yalnızca simge kalır. */}
      <span className="arac-yazi" aria-hidden="true">Sade mod{sadeMod && <span className="arac-ek"> açık</span>}</span>
    </button>
  )
}

// Ana sayfa ve öğretmen sayfaları için üst çubuk.
export function SiteUst({ arkaPlan }) {
  const linkler = [
    ['/#oyunlar', 'Oyunlar', 'oyun', '#C8EBD9', '#1F5A41'],
    ['/#kahramanlar', 'Arkadaşlar', 'yildiz', '#DCD3F5', '#5B4BA8'],
    ['/ogretmenler', 'Öğretmenler', 'kep', '#D5E8F7', '#2F6FA8'],
    ['/ogretmenler#aileler', 'Aileler', 'ev', '#FFE0CF', '#9A4F2C'],
  ]
  return (
    <header className="ust site-ust" style={arkaPlan ? { background: arkaPlan } : undefined}>
      <Logo />
      <nav className="site-nav" aria-label="Ana menü">
        {linkler.map(([to, ad, ikon, zemin, renk]) => (
          <NavLink key={ad} to={to} className="site-nav-link">
            <span className="nav-ikon" style={{ background: zemin }}><Ikon ad={ikon} renk={renk} /></span>
            {ad}
          </NavLink>
        ))}
      </nav>
      <div className="ust-araclar">
        <SadeModDugmesi />
        <Link to="/giris" className="dugme dugme-koyu">Giriş yap</Link>
      </div>
    </header>
  )
}

// Çocuk ekranları: Sesli oku, Sade mod ve Mola her zaman aynı yerde.
export function CocukUst({ altKisim }) {
  const { okuyor, sesliOku, molaVer } = useAyarlar()
  return (
    <header className="ust cocuk-ust">
      <div className="cocuk-ust-satir">
        <Logo />
        <div className="ust-araclar">
          <button type="button" className={`arac-dugme ${okuyor ? 'secili' : ''}`} onClick={sesliOku} aria-pressed={okuyor}>
            <Ikon ad="ses" boyut={18} />
            {okuyor ? 'Durdur' : 'Sesli oku'}
          </button>
          <SadeModDugmesi />
          <button type="button" className="mola-dugme" onClick={molaVer}>
            Mola <Ikon ad="mola" boyut={18} />
          </button>
        </div>
      </div>
      {altKisim}
    </header>
  )
}
