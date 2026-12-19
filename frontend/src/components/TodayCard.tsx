import type { Cift } from "../types";

/** "Bugün ne olacak?" kartı: kiminle, ne yapılacak, kaç dakika. Belirsizliği azaltır. */
export function TodayCard({
  ben,
  cift,
  adlar,
  adimAdlari,
  iletisimYazili,
  onBasla,
  onGeri,
  bekliyor,
}: {
  ben: string;
  cift: Cift;
  adlar: Record<string, string>;
  adimAdlari: Record<string, string>;
  iletisimYazili: boolean;
  onBasla: () => void;
  onGeri: () => void;
  bekliyor: boolean;
}) {
  const es = cift.ogrenci_a === ben ? cift.ogrenci_b : cift.ogrenci_a;
  const esAd = adlar[es] ?? es;
  const odak = cift.odak;
  const anlatanBen = odak?.anlatan === ben;
  const adimAd = odak ? adimAdlari[odak.adim] : "";

  const adimlar =
    cift.oturum_tipi === "isinma"
      ? [
          `${esAd} ile birlikte oynayacaksın.`,
          "İkinizde de yarım bir harita var. Elindeki ipuçlarını sırayla paylaşacaksınız.",
          "Doğru istasyonu birlikte seçeceksiniz.",
          "Bitince yol haritanda yeni bir istasyon açılır.",
        ]
      : [
          `${esAd} ile birlikte çalışacaksın.`,
          anlatanBen
            ? `Sen "${adimAd}" adımını anlatacaksın${iletisimYazili ? ", yazarak" : ""}.`
            : `${esAd} sana "${adimAd}" adımını anlatacak.`,
          "Birlikte yaklaşık 60 saniyelik bir görev çözeceksiniz.",
          anlatanBen
            ? `${esAd} kısa bir soru cevaplayacak. Doğru olursa köprü taşı kazanırsınız.`
            : "Sonunda kısa bir soru cevaplayacaksın. Yanlış cevap sorun değil, ipucu açılır.",
        ];

  return (
    <section className="adim-karti" aria-labelledby={`bugun-${ben}`}>
      <h3 id={`bugun-${ben}`}>Bugün ne olacak?</h3>
      <p className="sure-bilgisi">
        {cift.oturum_tipi === "isinma" ? "Isınma oyunu, yaklaşık 3 dakika" : "Uzman istasyonu, yaklaşık 5 dakika"}
      </p>
      <ol className="plan-listesi">
        {adimlar.map((a) => (
          <li key={a}>{a}</li>
        ))}
      </ol>
      <p className="guvence">İstediğin an "Mola ver" düğmesine basabilirsin. Açıklama yapman gerekmez.</p>
      <div className="dugme-sirasi">
        <button type="button" className="dugme dugme--ana" onClick={onBasla} disabled={bekliyor}>
          {bekliyor ? "Hazırlanıyor" : "Hazırım, başlayalım"}
        </button>
        <button type="button" className="dugme dugme--sessiz" onClick={onGeri}>
          Tercihlerime dön
        </button>
      </div>
    </section>
  );
}
