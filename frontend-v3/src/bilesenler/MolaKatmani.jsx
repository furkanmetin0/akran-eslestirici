import { useEffect, useRef } from 'react'
import { useAyarlar } from '../Ayarlar'
import Ikon from './Ikon'

// Mola onay sormaz, neden sormaz. Sakin bir ekran ve tek düğme.
export default function MolaKatmani() {
  const { mola, molaBitir } = useAyarlar()
  const dugme = useRef(null)
  useEffect(() => {
    if (mola) dugme.current?.focus()
  }, [mola])
  if (!mola) return null
  return (
    <div className="mola-katmani" role="dialog" aria-modal="true" aria-labelledby="mola-baslik">
      <div className="mola-kart">
        <span className="mola-ikon"><Ikon ad="mola" boyut={40} renk="#1F5A41" /></span>
        <h2 id="mola-baslik">Mola</h2>
        <p>İstediğin kadar dinlenebilirsin. Açıklama yapman gerekmez.</p>
        <p className="soluk">Derin bir nefes al. Hazır olduğunda kaldığın yerden devam edersin.</p>
        <button ref={dugme} type="button" className="dugme dugme-koyu dugme-buyuk" onClick={molaBitir}>
          Hazırım, devam et
        </button>
      </div>
    </div>
  )
}
