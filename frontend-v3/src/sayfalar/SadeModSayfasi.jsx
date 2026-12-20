import { useAyarlar } from '../Ayarlar'
import Ikon from '../bilesenler/Ikon'
import { SiteUst } from '../bilesenler/Ust'

const DEGISENLER = [
  ['Tek renk zemin', 'Pastel kutular kalkar. Zemin açık gri, kartlar beyaz ve ince çerçeveli.'],
  ['Gölge ve süs yok', 'Gölge, bulut, yapboz ve renkli taşlar gösterilmez. Çizimlerin rengi yumuşar.'],
  ['Tek odak', 'Ekranın üstünde yalnızca şimdiki görev ve tek düğme durur. Diğer sayfalar en altta yazıyla listelenir.'],
  ['Daha büyük yazı', 'Gövde yazısı 18 px yerine 21 px, satır aralığı daha geniş.'],
  ['Ses kapalı', 'Efekt sesi çalmaz. İsteyen “Sesli oku” düğmesini kullanır.'],
  ['Yerler değişmez', 'Mola düğmesi ve Sade mod anahtarı her zamanki yerinde durur.'],
]

// "Sade mod · Neler değişir" kartı
export default function SadeModSayfasi() {
  const { sadeMod, setSadeMod } = useAyarlar()
  return (
    <div className="sayfa">
      <SiteUst />
      <main className="cocuk-icerik" style={{ alignItems: 'center' }}>
        <section className="kart" style={{ maxWidth: 720, padding: 48, gap: 24 }}>
          <div className="satir" style={{ gap: 16 }}>
            <span className="ikon-kutu" style={{ background: 'var(--nane)' }}><Ikon ad="goz" boyut={24} renk="#1F5A41" /></span>
            <div>
              <span className="ust-baslik">Sade mod</span>
              <h1 style={{ fontSize: 34 }}>Tek tuşla daha sakin bir ekran</h1>
            </div>
          </div>
          <p className="soluk">Öğrenci, öğretmen ya da veli açabilir. Ayar kalıcıdır ve her cihazda aynı açılır.</p>
          <div className="satir" role="radiogroup" aria-label="Görünüm">
            <button type="button" role="radio" aria-checked={!sadeMod} className={`cip ${!sadeMod ? 'secili' : ''}`} onClick={() => setSadeMod(false)}>Normal</button>
            <button type="button" role="radio" aria-checked={sadeMod} className={`cip ${sadeMod ? 'secili' : ''}`} onClick={() => setSadeMod(true)}>Sade mod</button>
          </div>
          <ul className="liste-tik" style={{ gap: 14 }}>
            {DEGISENLER.map(([b, m]) => (
              <li key={b}><Ikon ad="tik" kalinlik={2.6} /><span><b style={{ fontFamily: 'Nunito' }}>{b}</b><br /><span className="soluk">{m}</span></span></li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  )
}
