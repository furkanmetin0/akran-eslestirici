import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { api } from './api'

// Uygulama geneli ayarlar: sade mod, sesli oku, mola ve o anki öğrenci.
const AyarlarCtx = createContext(null)
export const useAyarlar = () => useContext(AyarlarCtx)

export function AyarlarSaglayici({ children }) {
  const [sadeMod, setSadeModYerel] = useState(() => localStorage.getItem('sadeMod') === '1')
  const [okuyor, setOkuyor] = useState(false)
  const [mola, setMola] = useState(false)
  const [aktifOgrenci, setAktifOgrenci] = useState(null) // backend öğrenci özeti
  const molaIsleyici = useRef(null) // oturum ekranı kendi mola/devam isteğini buraya bağlar

  useEffect(() => {
    document.body.classList.toggle('sade', sadeMod)
    if (sadeMod) {
      // Sade modda kendiliğinden ses olmaz: süren sesli okuma durur.
      window.speechSynthesis?.cancel()
      setOkuyor(false)
    }
    localStorage.setItem('sadeMod', sadeMod ? '1' : '0')
  }, [sadeMod])

  // Öğrenci girince kendi kalıcı tercihi uygulanır.
  useEffect(() => {
    if (aktifOgrenci) setSadeModYerel(!!aktifOgrenci.tercih_profili?.sade_mod)
  }, [aktifOgrenci?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const setSadeMod = useCallback(
    async (acik) => {
      setSadeModYerel(acik)
      if (aktifOgrenci) {
        // Ayar kalıcıdır: öğrencinin tercih profiline yazılır.
        try {
          const tercih = await api.tercihKaydet(aktifOgrenci.id, { ...aktifOgrenci.tercih_profili, sade_mod: acik })
          setAktifOgrenci((o) => (o ? { ...o, tercih_profili: tercih } : o))
        } catch {
          /* çevrimdışı olsa da ekran sade kalır */
        }
      }
    },
    [aktifOgrenci],
  )

  const sesliOku = useCallback(() => {
    const ss = window.speechSynthesis
    if (!ss) return
    if (ss.speaking) {
      ss.cancel()
      setOkuyor(false)
      return
    }
    const metin = document.querySelector('main')?.innerText || ''
    const u = new SpeechSynthesisUtterance(metin.slice(0, 4000))
    u.lang = 'tr-TR'
    u.rate = 0.9
    u.onend = () => setOkuyor(false)
    setOkuyor(true)
    ss.speak(u)
  }, [])

  // Mola onay sormaz: basınca hemen açılır.
  const molaVer = useCallback(() => {
    window.speechSynthesis?.cancel()
    setMola(true)
    molaIsleyici.current?.('mola')
  }, [])
  const molaBitir = useCallback(() => {
    setMola(false)
    molaIsleyici.current?.('devam')
  }, [])

  return (
    <AyarlarCtx.Provider
      value={{ sadeMod, setSadeMod, okuyor, sesliOku, mola, molaVer, molaBitir, molaIsleyici, aktifOgrenci, setAktifOgrenci }}
    >
      {children}
    </AyarlarCtx.Provider>
  )
}
