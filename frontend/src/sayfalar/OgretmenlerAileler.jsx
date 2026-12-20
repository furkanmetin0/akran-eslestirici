import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import Ikon from '../bilesenler/Ikon'
import IsiHaritasi from '../bilesenler/IsiHaritasi'
import AltBilgi from '../bilesenler/AltBilgi'
import { Avatar, Dugme, HataKutusu } from '../bilesenler/Ortak'
import { SiteUst } from '../bilesenler/Ust'
import { useVeri } from '../yardimci'

// 03 Öğretmenler ve Aileler (tanıtım sayfası, ısı haritası canlı veriden)
export default function OgretmenlerAileler() {
  const git = useNavigate()
  const ozet = useVeri(api.ogretmenOzeti, [], 4000)
  const [hata, setHata] = useState(null)
  const v = ozet.veri
  const oneri = v?.oneriler?.[0]

  const karar = async (k) => {
    setHata(null)
    try {
      await api.oneriKarari(oneri.id, k)
      ozet.yenile()
    } catch (e) {
      setHata(e.message)
    }
  }

  return (
    <div className="sayfa">
      <section style={{ background: 'var(--mavi-acik)', borderRadius: '0 0 56px 56px' }}>
        <SiteUst />
        <div className="kahraman-ic" style={{ alignItems: 'flex-start' }}>
          <div className="sutun" style={{ gap: 24, maxWidth: 560, paddingTop: 32 }}>
            <div className="ust-baslik" style={{ color: 'var(--mavi)' }}>Öğretmenler için</div>
            <h1 style={{ fontSize: 60, lineHeight: 1.05 }}>Sınıfınızdaki köprüleri görün</h1>
            <p style={{ fontSize: 19 }}>Kimin nerede takıldığını, kimin kime anlatabileceğini görün. Önerileri tek tıkla uygulayın ya da yok sayın.</p>
            <div className="satir" style={{ flexWrap: 'wrap' }}>
              <Dugme buyuk ikon="ok" onClick={() => git('/ogretmen/panel')}>Demo iste</Dugme>
              <Dugme buyuk tur="beyaz" onClick={() => git('/ogretmen/panel')}>Paneli incele</Dugme>
            </div>
          </div>
          <div className="kart" style={{ flex: 1, maxWidth: 640 }}>
            <div className="kart-ust">
              <h2>{v ? '5. sınıf · Kesirler ısı haritası' : 'Isı haritası'}</h2>
              <span className="etiket" style={{ background: 'var(--nane-zemin)' }}><span style={{ width: 8, height: 8, borderRadius: 4, background: '#2E7D5B' }} />Canlı</span>
            </div>
            <HataKutusu hata={ozet.hata} tekrar={ozet.yenile} />
            {v && <IsiHaritasi ogrenciler={v.ogrenciler.slice(0, 5)} />}
            {oneri && (
              <div className="oneri">
                <span><b>Öneri:</b> {oneri.metin}</span>
                <span className="soluk kucuk">Dayanak: {oneri.dayanak}</span>
                <div className="satir">
                  <Dugme tur="mavi" onClick={() => karar('uygula')}>Uygula</Dugme>
                  <Dugme tur="sade" onClick={() => karar('yok_say')}>Yok say</Dugme>
                </div>
              </div>
            )}
            <HataKutusu hata={hata} />
          </div>
        </div>
      </section>

      <section className="bolum">
        <div className="uc-kart">
          {[
            ['grafik', 'Isı haritası', 'Her öğrencinin 4 mikro adımdaki durumu tek bakışta.'],
            ['kisiler', 'Akıllı eşleşme', 'Açık ve güçlü yanlara göre, tanıdık arkadaş önceliğiyle.'],
            ['tik', 'Öneriyi sen onayla', 'Sistem önerir, karar her zaman öğretmenindir.'],
          ].map(([ikon, b, m]) => (
            <div key={b} className="kart">
              <span className="ikon-kutu" style={{ background: 'var(--mavi-zemin)' }}><Ikon ad={ikon} renk="#2F6FA8" /></span>
              <h3 style={{ fontSize: 24 }}>{b}</h3>
              <p className="soluk">{m}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bolum" id="aileler">
        <div className="kart" style={{ background: 'var(--seftali-zemin)', border: 'none', padding: 48, flexDirection: 'row', flexWrap: 'wrap', gap: 40 }}>
          <div className="sutun" style={{ flex: 1, minWidth: 300, gap: 16 }}>
            <div className="ust-baslik" style={{ color: 'var(--seftali-koyu)' }}>Aileler için</div>
            <h2 style={{ fontSize: 44 }}>Çocuğunuzun köprüsü, evde de görünür</h2>
            <p>Puan ya da sıralama yok. Haftada bir, kimle neyi konuştuğunu anlatan sade bir özet gelir.</p>
            <img src="/gorseller/aile.jpg" alt="Bir öğrenci annesine tabletten haftalık özeti gösteriyor" style={{ borderRadius: 28, maxHeight: 280, objectFit: 'cover' }} />
          </div>
          <div className="sutun" style={{ flex: 1, minWidth: 300, gap: 16 }}>
            <AileKarti baslik="Bu hafta ne oldu?">
              {(() => {
                const d = v?.ogrenciler?.find((o) => o.asama !== null)
                return d ? `${d.ad} bu dönem ${d.katilim.tamamlanan_oturum} oturum yaptı.` : 'Deniz, Ada ile 3 oturum yaptı ve 2 köprü taşı koydu.'
              })()}
            </AileKarti>
            <AileKarti baslik="Evde konuşmak için">“Bir pastayı 4 kişiye mi, 2 kişiye mi bölersen dilimler büyük olur?”</AileKarti>
            <AileKarti baslik="Sakin ayarlar">Sade mod ve ses tercihi evde de aynı açılır.</AileKarti>
            <div className="satir"><Avatar ad="Deniz" boyut={56} /><Avatar ad="Ada" boyut={56} /><Avatar ad="Ece" boyut={56} /></div>
          </div>
        </div>
      </section>
      <AltBilgi />
    </div>
  )
}

function AileKarti({ baslik, children }) {
  return (
    <div className="kart" style={{ padding: 22, gap: 6 }}>
      <b style={{ fontFamily: 'Nunito', fontSize: 19 }}>{baslik}</b>
      <span className="soluk">{children}</span>
    </div>
  )
}
