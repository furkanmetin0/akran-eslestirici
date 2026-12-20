import { Link } from 'react-router-dom'
import { Logo } from './Ortak'

export default function AltBilgi() {
  return (
    <footer className="alt-bilgi">
      <div className="sutun" style={{ maxWidth: 320 }}>
        <Logo />
        <p className="soluk kucuk">Her çocuğun hem öğrendiği hem öğrettiği sakin bir akran öğrenme alanı.</p>
      </div>
      <div className="alt-bilgi-sutunlar">
        <div><b>Platform</b><Link to="/#oyunlar">Oyunlar</Link><Link to="/#kahramanlar">Arkadaşlar</Link><Link to="/#nasil">Nasıl çalışır</Link></div>
        <div><b>Kimler için</b><Link to="/giris">Çocuklar</Link><Link to="/ogretmenler">Öğretmenler</Link><Link to="/ogretmenler#aileler">Aileler</Link></div>
        <div><b>Destek</b><Link to="/sade-mod">Erişilebilirlik</Link><a href="#">Gizlilik</a><a href="#">İletişim</a></div>
      </div>
    </footer>
  )
}
