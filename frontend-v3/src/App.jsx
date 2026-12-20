import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import MolaKatmani from './bilesenler/MolaKatmani'
import AnaSayfa from './sayfalar/AnaSayfa'
import GirisSecimi from './sayfalar/GirisSecimi'
import CocukAlani from './sayfalar/CocukAlani'
import OzelPanel from './sayfalar/OzelPanel'
import Oturum from './sayfalar/Oturum'
import OgrenciPaneli from './sayfalar/OgrenciPaneli'
import Teshis from './sayfalar/Teshis'
import OgretmenlerAileler from './sayfalar/OgretmenlerAileler'
import OgretmenPaneli from './sayfalar/OgretmenPaneli'
import SadeModSayfasi from './sayfalar/SadeModSayfasi'
import Bulunamadi from './sayfalar/Bulunamadi'

// Ekran → yol eşlemesi (tasarım dosyalarındaki numaralarla):
// 01 Ana sayfa /                       00 Giriş seçimi /giris
// 02 Çocuk alanı /cocuk/:id            02b Sade mod: her ekranda üstteki anahtar
// 04 Özel öğrenci paneli /ozel/:id     05 Isınma oyunu + Kesir istasyonu /oturum/:oid/:ogrenci
// 06 Öğrenci paneli /ogrenci/:id       Teşhis /teshis/:id
// 03 Öğretmenler ve Aileler /ogretmenler
// 07 Sınıfa açılma akışı: /ogretmen/panel (onay) + /ozel/:id (öğrencinin gördüğü)
export default function App() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
    else window.scrollTo(0, 0)
  }, [pathname, hash])

  return (
    <>
      <Routes>
        <Route path="/" element={<AnaSayfa />} />
        <Route path="/giris" element={<GirisSecimi />} />
        <Route path="/cocuk/:id" element={<CocukAlani />} />
        <Route path="/ozel/:id" element={<OzelPanel />} />
        <Route path="/oturum/:oid/:ogrenci" element={<Oturum />} />
        <Route path="/ogrenci/:id" element={<OgrenciPaneli />} />
        <Route path="/teshis/:id" element={<Teshis />} />
        <Route path="/ogretmenler" element={<OgretmenlerAileler />} />
        <Route path="/ogretmen/panel" element={<OgretmenPaneli />} />
        <Route path="/sade-mod" element={<SadeModSayfasi />} />
        <Route path="*" element={<Bulunamadi />} />
      </Routes>
      <MolaKatmani />
    </>
  )
}
