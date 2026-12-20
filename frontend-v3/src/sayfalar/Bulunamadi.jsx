import { Link } from 'react-router-dom'
import { SiteUst } from '../bilesenler/Ust'

export default function Bulunamadi() {
  return (
    <div className="sayfa">
      <SiteUst />
      <main className="icerik sutun" style={{ padding: 56 }}>
        <h1>Bu sayfa yok</h1>
        <p>Yolu bulamadık. <Link to="/">Ana sayfaya dön</Link></p>
      </main>
    </div>
  )
}
