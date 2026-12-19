import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api";
import { SinifKoprusu, skorSinifi, skorYaz } from "../components/Visuals";
import { CanliOyunAraclari } from "../ogretmen/CanliOyunAraclari";
import { OgrenciKarti } from "../ogretmen/OgrenciKarti";
import { YeniArkadasSecimi } from "../ogretmen/YeniArkadasSecimi";
import type { BaglantiDurumu, Oneri, Sinif } from "../types";
import { usePolling } from "../usePolling";

/** Öğretmen paneli: ısı haritası, kural tabanlı öneriler, sınıf köprüsü, öğrenciler ve eşleşmeler.
 *  Yalnızca gözlemlenebilir eğitim verisi gösterilir; tanı ya da duygu çıkarımı yoktur. */
const BAGLANTI: Record<BaglantiDurumu, string> = {
  bagli: "Bağlı",
  bekliyor: "Bekliyor",
  oturumda: "Oturumda",
  duraklatildi: "Duraklatıldı",
  bagli_degil: "Bağlı değil",
};

export function TeacherPage({ sinif }: { sinif: Sinif }) {
  const ozet = usePolling(api.ogretmen, 1500);
  const eslesme = usePolling(useCallback(() => api.eslestir(), []), 4000);
  const [islemde, setIslemde] = useState<string | null>(null);
  const [geriBildirim, setGeriBildirim] = useState<string | null>(null);
  // Aşama 2 → 3 önerisinde seçilen ilk yeni arkadaş (öneri id -> öğrenci id | null). Varsayılan: önerilen aday.
  const [secimler, setSecimler] = useState<Record<string, string | null>>({});
  const secim = (o: Oneri) => (o.id in secimler ? secimler[o.id] : (o.yeni_arkadas_adaylari?.[0]?.id ?? null));
  // Öğrenciler tablosunda adına tıklanan öğrencinin kartı açılır.
  const [seciliOgrenci, setSeciliOgrenci] = useState<string | null>(null);
  const kartRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (seciliOgrenci) kartRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [seciliOgrenci]);

  const adlar = Object.fromEntries(sinif.ogrenciler.map((o) => [o.id, o.ad]));
  const veri = ozet.veri;

  const karar = async (id: string, k: "uygula" | "yok_say", yeniArkadas?: string | null) => {
    setIslemde(id);
    try {
      await api.oneriKarari(id, k, yeniArkadas ?? undefined);
      setGeriBildirim(k === "uygula" ? "Öneri uygulandı." : "Öneri yok sayıldı.");
      await ozet.yenile();
      await eslesme.yenile();
    } catch (e) {
      setGeriBildirim(e instanceof Error ? e.message : "Karar kaydedilemedi");
    } finally {
      setIslemde(null);
    }
  };

  if (!veri) {
    return <p className="bilgi-karti">{ozet.hata ? `Panel yüklenemedi: ${ozet.hata}` : "Panel yükleniyor"}</p>;
  }

  const toplam = veri.ogrenciler.length;

  return (
    <div className="ogretmen">
      <header className="ogretmen__baslik">
        <h1>Öğretmen paneli</h1>
        <p>
          Isı haritası ve öneriler bir dakikada okunur. Öğrencinin adına tıklayınca öğrenci kartı açılır: aşama, tanıdık
          akran grubu, katılım ve ikili geçmişi.
        </p>
      </header>

      {seciliOgrenci && (
        <div ref={kartRef} className="ogretmen__kart">
          <OgrenciKarti
            ogrenciId={seciliOgrenci}
            onKapat={() => setSeciliOgrenci(null)}
            onDegisti={() => {
              ozet.yenile();
              eslesme.yenile();
            }}
          />
        </div>
      )}

      <section className="ogretmen__harita yuzey" aria-labelledby="harita-baslik">
        <h2 id="harita-baslik">Sınıfın açık haritası</h2>
        <p className="aciklama-metni">Her adımda açığı olan öğrenci sayısı (skor 0,50'nin altında).</p>
        <ul className="isi-haritasi">
          {sinif.adimlar.map((a) => {
            const n = veri.isi_haritasi[a.id] ?? 0;
            return (
              <li key={a.id}>
                <span className="isi-haritasi__ad">
                  {a.id} {a.ad}
                </span>
                <span className="isi-haritasi__cubuk" aria-hidden="true">
                  <span style={{ width: `${(n / toplam) * 100}%` }} className={n > toplam / 2 ? "yogun" : ""} />
                </span>
                <span className="isi-haritasi__sayi">
                  {n}/{toplam}
                </span>
              </li>
            );
          })}
        </ul>
        <SinifKoprusu tas={veri.sinif_koprusu.tas} hedef={veri.sinif_koprusu.hedef} />
      </section>

      <section className="ogretmen__oneriler yuzey" aria-labelledby="oneri-baslik">
        <h2 id="oneri-baslik">Bu haftanın önerileri</h2>
        <p className="aciklama-metni">Öneriler açık kurallardan üretilir. Son karar sizindir.</p>
        {geriBildirim && (
          <p className="panel-uyarisi panel-uyarisi--olumlu" role="status">
            {geriBildirim}
          </p>
        )}
        {veri.oneriler.length === 0 ? (
          <p className="bos-durum">Şu an yeni öneri yok. Oturumlar ilerledikçe burada görünecek.</p>
        ) : (
          <ul className="oneri-listesi">
            {veri.oneriler.map((o) => (
              <li key={o.id} className={`oneri oneri--${o.tur}`}>
                <p className="oneri__metin">{o.metin}</p>
                <p className="oneri__dayanak">Dayandığı veri: {o.dayanak}</p>
                {o.yeni_arkadas_adaylari && o.ogrenci && (
                  <YeniArkadasSecimi
                    adaylar={o.yeni_arkadas_adaylari}
                    secili={secim(o)}
                    onSec={(id) => setSecimler((s) => ({ ...s, [o.id]: id }))}
                    grup={o.id}
                  />
                )}
                {o.ogrenci && (
                  <button type="button" className="metin-dugmesi" onClick={() => setSeciliOgrenci(o.ogrenci)}>
                    {adlar[o.ogrenci]} adlı öğrencinin kartını aç
                  </button>
                )}
                <div className="dugme-sirasi">
                  <button
                    type="button"
                    className="dugme dugme--ana dugme--kucuk"
                    disabled={islemde === o.id}
                    onClick={() => karar(o.id, "uygula", o.yeni_arkadas_adaylari ? secim(o) : undefined)}
                  >
                    {o.yeni_arkadas_adaylari ? "Onayla" : "Uygula"}
                  </button>
                  <button
                    type="button"
                    className="dugme dugme--sessiz dugme--kucuk"
                    disabled={islemde === o.id}
                    onClick={() => karar(o.id, "yok_say")}
                  >
                    {o.yeni_arkadas_adaylari ? "Şimdilik bekle" : "Yok say"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="ogretmen__tablo yuzey" aria-labelledby="ogrenci-baslik">
        <h2 id="ogrenci-baslik">Öğrenciler</h2>
        <div className="tablo-kaydirma">
          <table>
            <caption className="gorunmez">Öğrencilerin adım skorları, aşamaları ve katılımı</caption>
            <thead>
              <tr>
                <th scope="col">Öğrenci</th>
                {sinif.adimlar.map((a) => (
                  <th key={a.id} scope="col" title={a.ad}>
                    {a.id}
                  </th>
                ))}
                <th scope="col">Kademeli köprü</th>
                <th scope="col">Oturum</th>
                <th scope="col">Mola</th>
                <th scope="col">Bağlantı</th>
              </tr>
            </thead>
            <tbody>
              {veri.ogrenciler.map((o) => (
                <tr key={o.id} className={seciliOgrenci === o.id ? "secili-satir" : undefined}>
                  <th scope="row">
                    <button
                      type="button"
                      className="metin-dugmesi metin-dugmesi--ad"
                      aria-expanded={seciliOgrenci === o.id}
                      onClick={() => setSeciliOgrenci(seciliOgrenci === o.id ? null : o.id)}
                    >
                      {o.ad}
                    </button>
                  </th>
                  {sinif.adimlar.map((a) => (
                    <td key={a.id}>
                      <span className={`skor ${skorSinifi(o.skorlar[a.id])}`}>{skorYaz(o.skorlar[a.id])}</span>
                    </td>
                  ))}
                  <td>{o.asama !== null ? `Aşama ${o.asama}` : "Yok"}</td>
                  <td>{o.katilim.tamamlanan_oturum}</td>
                  <td>{o.katilim.mola}</td>
                  <td>
                    <span className={`baglanti-etiketi baglanti-etiketi--${o.baglanti ?? "bagli_degil"}`}>
                      {BAGLANTI[o.baglanti ?? "bagli_degil"]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="lejant">
          <span className="skor skor--acik">Açık</span> 0,50'nin altı
          <span className="skor skor--orta">Gelişiyor</span> 0,50–0,74
          <span className="skor skor--guclu">Güçlü</span> 0,75 ve üstü
        </p>
      </section>

      <CanliOyunAraclari sinif={sinif} />

      <section className="ogretmen__eslesmeler yuzey" aria-labelledby="eslesme-baslik">
        <h2 id="eslesme-baslik">Bugünün eşleşmeleri</h2>
        {!eslesme.veri ? (
          <p className="bos-durum">Eşleşmeler hesaplanıyor</p>
        ) : (
          <ul className="eslesme-listesi">
            {eslesme.veri.ciftler.map((c) => (
              <li key={`${c.ogrenci_a}-${c.ogrenci_b}`}>
                <p className="eslesme-listesi__ikili">
                  {adlar[c.ogrenci_a]} ve {adlar[c.ogrenci_b]}
                  {c.kontrol_eden && <> (kontrol eden: {adlar[c.kontrol_eden]})</>}
                </p>
                <p className="eslesme-listesi__neden">{c.neden}</p>
                <p className="eslesme-listesi__tip">
                  {c.oturum_tipi === "isinma" ? "Isınma oyunu" : "Uzman istasyonu"}
                  {c.karsilikli ? ", iki yönlü" : ", tek yönlü"}
                </p>
              </li>
            ))}
            {eslesme.veri.eslesmeyen.length > 0 && (
              <li className="eslesme-listesi__bos">
                Bu turda eşleşmeyen: {eslesme.veri.eslesmeyen.map((id) => adlar[id] ?? id).join(", ")}. Öğretmen
                masasında birlikte çalışabilirler.
              </li>
            )}
          </ul>
        )}
      </section>
    </div>
  );
}
