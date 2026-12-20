import { Link, useNavigate } from 'react-router-dom'
import Ikon from '../bilesenler/Ikon'
import { Avatar, Dugme } from '../bilesenler/Ortak'
import { SiteUst } from '../bilesenler/Ust'
import AltBilgi from '../bilesenler/AltBilgi'

const KAHRAMANLAR = [
  ['Deniz', 'Sakin ve meraklı. Trenleri ve soru sormayı sever.', '#EAF5FF'],
  ['Ece', 'Sırasını bekler, ipucunu paylaşır.', '#EEF8F2'],
  ['Ada', 'Anlatmayı sever, örnekle açıklar.', '#FFF1EA'],
  ['Can', 'Kulaklığıyla rahat eder, çok dikkatlidir.', '#F6F3FF'],
  ['Mert', 'Yeni istasyonları keşfetmeyi sever.', '#FFF9DC'],
]

const ADIMLAR = [
  ['Nerede takıldığını bul', 'Konu 4 mikro adıma bölünür. Kısa sorularla her çocuğun açık ve güçlü olduğu adım bulunur.', ['Süre baskısı yok', 'Yanlış cevap puan götürmez']],
  ['Doğru arkadaşla eşleş', 'Birinin açığı, diğerinin güçlü olduğu adımla eşleşir. Mümkünse iki yönlü, böylece ikisi de anlatır.', ['Tanıdık arkadaş önceliği', 'Herkes hem anlatır hem dinler']],
  ['Isınma oyunuyla başla', 'Tren ya da uzay haritasında iki yarım ipucu birleştirilir. Sıra kimdeyse ekranda açıkça görünür.', ['Sıra göstergesi', 'Hazır cümle kartları']],
  ['Köprü taşını koy', 'Uzman istasyonunda biri anlatır, diğeri anlama kontrolünü yapar. Açık kapanınca köprüye bir taş eklenir.', ['Öğretmen ilerlemeyi canlı görür', 'Her adımda Mola düğmesi']],
]

const OYUNLAR = [
  ['Tren Haritası', 'Yarım ipuçlarını birleştir, doğru istasyonu seç.', 'Isınma · 2 kişi', '/gorseller/tren.jpg', '#C8EBD9'],
  ['Uzay Haritası', 'Gezegenler arasında ipucu paylaş.', 'Isınma · 2 kişi', '/gorseller/uzay.jpg', '#DCD3F5'],
  ['Kesir İstasyonu', 'Anlat, dinle, köprü taşını koy.', 'Uzman istasyonu', '/gorseller/kesir.jpg', '#FFF1B8'],
]

const SAKIN = [
  ['mola', 'Mola düğmesi', 'Her ekranda sağ üstte. Onay sormaz.'],
  ['goz', 'Sade mod', 'Hareketsiz, süssüz, büyük yazı, tek odak.'],
  ['ses', 'Sesli oku', 'Varsayılan sessiz, istersen okur.'],
  ['zil', 'Önce haber ver', 'Değişiklikten önce “Ne olacak?” kartı.'],
]

export default function AnaSayfa() {
  const git = useNavigate()
  return (
    <div className="sayfa">
      <section className="kahraman">
        <SiteUst />
        <div className="kahraman-ic">
          <div className="sutun" style={{ gap: 24, maxWidth: 640 }}>
            <div style={{ font: '800 18px Nunito' }}>Yeni: 5. sınıf Kesirler dünyası açıldı</div>
            <div className="etiket" style={{ padding: '10px 20px', fontWeight: 500, fontSize: 16 }}>
              <b style={{ fontFamily: 'Nunito', fontWeight: 900 }}>Birlikte öğren, birlikte büyü</b> · Sınıflar için akran öğrenme
            </div>
            <h1>Her çocuk hem öğrenir hem öğretir</h1>
            <p style={{ fontSize: 20 }}>
              AkraNet, sınıftaki çocukları birbirinin güçlü yanıyla eşleştirir. Sakin ekranlar, sıra göstergesi ve her an
              basılabilen Mola düğmesi sayesinde otizmli çocuklar da dahil herkes kendi hızında katılır.
            </p>
            <div className="satir" style={{ gap: 14, flexWrap: 'wrap' }}>
              <Dugme buyuk ikon="ok" onClick={() => git('/giris')}>Oyuna başla</Dugme>
              <Dugme buyuk tur="beyaz" onClick={() => git('/ogretmen/panel')}>Öğretmen olarak dene</Dugme>
            </div>
            <div className="istatistik">
              <div><b>4</b>mikro adımda konu</div>
              <div><b>2</b>yönlü eşleşme</div>
              <div><b>0</b>kırmızı uyarı ya da süre baskısı</div>
            </div>
          </div>
          <div className="kahraman-gorsel">
            <img src="/gorseller/hero.jpg" alt="Üç öğrenci yapboz parçalarından bir köprü kuruyor" />
            <div className="balon sol">Önce paydalara bakalım.</div>
            <div className="balon sag">Payda küçükse parçalar büyük olur.</div>
          </div>
        </div>
      </section>

      <section className="bolum" id="kahramanlar">
        <div className="bolum-ust">
          <div className="sutun" style={{ gap: 10 }}>
            <div className="ust-baslik">Kahramanlarımız</div>
            <h2>Sınıftaki arkadaşlarla tanış</h2>
            <p className="soluk">5. ve 8. sınıf arasındaki öğrenciler kendi karakter çizimini seçer. Gerçek fotoğraf gerekmez.</p>
          </div>
          <Link className="ok-link" to="/giris">Tümünü gör <Ikon ad="ok" /></Link>
        </div>
        <div className="karakterler">
          {KAHRAMANLAR.map(([ad, metin, renk]) => (
            <div key={ad} className="karakter" style={{ background: renk }}>
              <Avatar ad={ad} boyut={150} />
              <b>{ad}</b>
              <p style={{ fontSize: 16, lineHeight: 1.5 }}>{metin}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bolum" id="nasil" style={{ alignItems: 'center', gap: 56 }}>
        <div className="sutun" style={{ alignItems: 'center', textAlign: 'center', gap: 14 }}>
          <div className="ust-baslik" style={{ color: 'var(--mavi)' }}>Nasıl çalışır</div>
          <h2 style={{ fontSize: 56 }}>Dört adımda bir köprü</h2>
          <p className="soluk" style={{ fontSize: 20 }}>Teşhisten ilk köprü taşına kadar.</p>
        </div>
        <div className="adimlar">
          {ADIMLAR.map(([baslik, metin, maddeler], i) => {
            const solda = i % 2 === 0
            const kart = (
              <div className={`kart adim-kart ${solda ? 'sag' : ''}`}>
                <h3 style={{ fontSize: 26 }}>{baslik}</h3>
                <p className="soluk">{metin}</p>
                <ul className="liste-tik soluk kucuk">
                  {maddeler.map((m) => <li key={m}><Ikon ad="tik" kalinlik={2.6} />{m}</li>)}
                </ul>
              </div>
            )
            return (
              <div className="adim-satir" key={baslik}>
                {solda ? kart : <div className="bos" />}
                <div className="adim-no"><span>{i + 1}</span>{i < 3 && <i />}</div>
                {solda ? <div className="bos" /> : kart}
              </div>
            )
          })}
        </div>
      </section>

      <section className="bolum" id="oyunlar">
        <div className="bolum-ust">
          <div className="sutun" style={{ gap: 10 }}>
            <div className="ust-baslik" style={{ color: '#2E7D5B' }}>Oyun dünyası</div>
            <h2>İki kişiyle oynanan haritalar</h2>
          </div>
          <Link className="ok-link" to="/giris">Bütün oyunlar <Ikon ad="ok" /></Link>
        </div>
        <div className="oyun-kartlari">
          {OYUNLAR.map(([ad, metin, etiket, gorsel, renk]) => (
            <div key={ad} className="oyun-karti" style={{ background: renk }}>
              <img src={gorsel} alt={`${ad} çizimi`} />
              <div className="oyun-karti-alt">
                <span className="etiket">{etiket}</span>
                <div className="satir" style={{ justifyContent: 'space-between', gap: 16 }}>
                  <div>
                    <h3 style={{ fontSize: 28 }}>{ad}</h3>
                    <p style={{ fontSize: 16 }}>{metin}</p>
                  </div>
                  <button type="button" className="yuvarlak-dugme" aria-label={`${ad} oyna`} onClick={() => git('/giris')}>
                    <Ikon ad="oynat" renk="#fff" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bolum">
        <div className="sutun" style={{ alignItems: 'center', textAlign: 'center', gap: 10 }}>
          <div className="ust-baslik" style={{ color: 'var(--mavi)' }}>Kimler için</div>
          <h2>Sınıftaki herkes için bir köprü</h2>
        </div>
        <div className="uc-kart">
          <KimlerKarti zemin="#EEF8F2" renk="#1F5A41" ikon="yildiz" baslik="Çocuklar için" to="/giris" link="Oyuna başla">
            Tek ekranda tek görev. Sıra, kalan süre ve Mola düğmesi hep aynı yerde.
          </KimlerKarti>
          <KimlerKarti zemin="#EAF5FF" renk="#2F6FA8" ikon="grafik" baslik="Öğretmenler için" to="/ogretmen/panel" link="Öğretmen paneli">
            Sınıfın ısı haritası, önerilen eşleşmeler ve tek tıkla uygulanan öneriler.
          </KimlerKarti>
          <KimlerKarti zemin="#FFF1EA" renk="#9A4F2C" ikon="kalp" baslik="Aileler için" to="/ogretmenler#aileler" link="Aile rehberi">
            Çocuğunuzun bu hafta kimle, neyi konuştuğunu sade bir özetle görün.
          </KimlerKarti>
        </div>
      </section>

      <section className="sakin-bolum">
        <div className="sutun" style={{ flex: 1, gap: 16 }}>
          <div className="ust-baslik" style={{ color: '#A9D3F2' }}>Sakin tasarım</div>
          <h2>Parlak değil, rahat. Hızlı değil, net.</h2>
          <p style={{ color: '#D7DEEA' }}>
            Kırmızı hata rengi, yanıp sönen öğe ve ani ses yoktur. Anlam her zaman renk, simge ve yazıyla birlikte verilir.
          </p>
          <Link to="/sade-mod" className="ok-link" style={{ color: '#A9D3F2' }}>Sade modda neler değişir? <Ikon ad="ok" /></Link>
        </div>
        <div className="sakin-izgara">
          {SAKIN.map(([ikon, b, s]) => (
            <div key={b}>
              <span className="ikon-kutu" style={{ background: 'var(--nane)' }}><Ikon ad={ikon} boyut={24} renk="#1F5A41" /></span>
              <b>{b}</b>
              <span>{s}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="bolum">
        <div className="iki-sutun" style={{ gridTemplateColumns: '1.4fr 1fr' }}>
          {/* Tasarımda yer tutucu: gerçek bir görüş gelince buraya yazılacak. */}
          <div className="kart" style={{ background: 'var(--lavanta-zemin)', border: 'none', flexDirection: 'row', alignItems: 'center', gap: 32, padding: 48 }}>
            <Avatar ad="Can" boyut={120} />
            <div className="sutun">
              <p style={{ font: '900 30px/1.3 Nunito' }}>“[Gerçek bir öğretmen ya da veli görüşü buraya gelecek.]”</p>
              <p className="soluk">[Ad Soyad] · [Okul / rol]</p>
            </div>
          </div>
          <div className="kart" style={{ background: 'var(--seftali)', border: 'none', padding: 48 }}>
            <h2 style={{ fontSize: 34 }}>Sınıfınızda denemek ister misiniz?</h2>
            <p>Kısa bir demo ile kendi sınıfınızın köprüsünü birlikte kuralım.</p>
            <Dugme className="" ikon="ok" onClick={() => git('/ogretmen/panel')} style={{ alignSelf: 'flex-start' }}>Demo iste</Dugme>
          </div>
        </div>
      </section>

      <AltBilgi />
    </div>
  )
}

function KimlerKarti({ zemin, renk, ikon, baslik, to, link, children }) {
  return (
    <div style={{ background: zemin }}>
      <span className="ikon-kutu" style={{ width: 64, height: 64, borderRadius: 20, background: '#fff' }}>
        <Ikon ad={ikon} boyut={30} renk={renk} />
      </span>
      <h3>{baslik}</h3>
      <p>{children}</p>
      <Link to={to} className="ok-link" style={{ color: renk }}>{link} <Ikon ad="ok" /></Link>
    </div>
  )
}
