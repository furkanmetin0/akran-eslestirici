import { api } from './api'
import { useAyarlar } from './Ayarlar'
import { useCallback, useEffect, useRef, useState } from 'react'

// Skor eşikleri backend'deki motor.GAP (0.5) ve motor.STRENGTH (0.75) ile aynı.
export const ACIK_ESIGI = 0.5
export const GUCLU_ESIGI = 0.75

export function skorDurumu(skor) {
  if (skor >= GUCLU_ESIGI) return { ad: 'Güçlü', sinif: 'guclu' }
  if (skor < ACIK_ESIGI) return { ad: 'Açık', sinif: 'acik' }
  return { ad: 'Gelişiyor', sinif: 'gelisiyor' }
}

const CIZIMLER = ['ada', 'can', 'deniz', 'ece', 'mert']
export function cizim(ad = '') {
  const k = ad
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
  return CIZIMLER.includes(k) ? `/gorseller/${k}.jpg` : null
}

export const TEMA_GORSELI = { trenler: '/gorseller/tren.jpg', uzay: '/gorseller/uzay.jpg' }

// Veriyi yükler; hata ve yükleniyor durumunu döner. aralik verilirse yoklar.
export function useVeri(getir, bagimliliklar = [], aralik) {
  const [veri, setVeri] = useState(null)
  const [hata, setHata] = useState(null)
  const [yukleniyor, setYukleniyor] = useState(true)
  const getirRef = useRef(getir)
  getirRef.current = getir

  const yenile = useCallback(async () => {
    try {
      const v = await getirRef.current()
      setVeri(v)
      setHata(null)
      return v
    } catch (e) {
      setHata(e.message)
    } finally {
      setYukleniyor(false)
    }
  }, [])

  useEffect(() => {
    setYukleniyor(true)
    yenile()
    if (!aralik) return
    const t = setInterval(yenile, aralik)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, bagimliliklar)

  return { veri, hata, yukleniyor, yenile, setVeri }
}

// Doğrudan adresle gelinse de öğrenciyi yükler ve uygulama genelinde "aktif öğrenci" yapar.
export function useOgrenci(id) {
  const { setAktifOgrenci } = useAyarlar()
  const sonuc = useVeri(() => api.ogrenci(id), [id])
  useEffect(() => {
    if (sonuc.veri) setAktifOgrenci(sonuc.veri)
  }, [sonuc.veri, setAktifOgrenci])
  return sonuc
}

export const ADIM_ADLARI = {
  M1: 'Modelden kesri okuma',
  M2: 'Denk kesirleri bulma',
  M3: 'Kesirleri karşılaştırma',
  M4: 'Günlük hayatta kesir',
}

export function enGucluAdim(skorlar = {}) {
  return Object.entries(skorlar).sort((a, b) => b[1] - a[1])[0]?.[0] || 'M1'
}

// Türkçe ek uyumu: Ada'nın / Baran'ın, Ada'ya / Baran'a, Ada'da / Mert'te.
const UNLULER = 'aeıioöuü'
const SERT = 'fstkçşhp'
function sonUnlu(ad) {
  const k = ad.toLocaleLowerCase('tr')
  for (let i = k.length - 1; i >= 0; i--) if (UNLULER.includes(k[i])) return k[i]
  return 'e'
}
const ince = (u) => 'eiöü'.includes(u)
const dar = (u) => ({ a: 'ı', ı: 'ı', o: 'u', u: 'u', e: 'i', i: 'i', ö: 'ü', ü: 'ü' })[u]
const unluyleBiter = (ad) => UNLULER.includes(ad.toLocaleLowerCase('tr').slice(-1))
export const ek = {
  in: (ad = '') => `${ad}'${unluyleBiter(ad) ? 'n' : ''}${dar(sonUnlu(ad))}n`,
  e: (ad = '') => `${ad}'${unluyleBiter(ad) ? 'y' : ''}${ince(sonUnlu(ad)) ? 'e' : 'a'}`,
  de: (ad = '') => `${ad}'${SERT.includes(ad.slice(-1).toLocaleLowerCase('tr')) ? 't' : 'd'}${ince(sonUnlu(ad)) ? 'e' : 'a'}`,
}
