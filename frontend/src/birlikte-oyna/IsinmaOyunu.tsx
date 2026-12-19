import { type ReactNode, useState } from "react";
import type { HamleTuru } from "../api";
import type { Iletisim, Oturum } from "../types";
import { EmojiDugmeleri } from "./EmojiDugmeleri";
import { bulunma } from "../ekler";

/** Aşama 1 ısınma oyunu: Yarım harita. İki öğrencide ipuçlarının yarısı var; paylaşınca hedef bulunur. */
export function IsinmaOyunu({
  oturum,
  ben,
  adlar,
  iletisim,
  onHamle,
  basariEki,
}: {
  oturum: Oturum;
  ben: string;
  adlar: Record<string, string>;
  iletisim: Iletisim;
  onHamle: (tur: HamleTuru, deger?: string | number) => void;
  /** Başarı kartının altına eklenecek içerik (kademeli öğrencide "Hazırım" düğmesi). */
  basariEki?: ReactNode;
}) {
  const oyun = oturum.oyun!;
  const siraBende = oturum.sira === ben;
  const es = oturum.ogrenciler.find((x) => x !== ben)!;
  const esAd = adlar[es] ?? es;
  const paylastiklarim = new Set(oturum.paylasilan.filter((p) => p.ogrenci === ben).map((p) => p.metin));
  const [sonSecim, setSonSecim] = useState<number | null>(null);
  const yanlis = oturum.anlama_kontrolu && !oturum.anlama_kontrolu.dogru_mu ? oturum.anlama_kontrolu.cevap : null;

  if (oturum.bitti) {
    return (
      <section className="adim-karti adim-karti--basari" aria-live="polite">
        <h3>Birlikte vardınız</h3>
        <p className="buyuk-cevap">{oyun.secenekler[oturum.anlama_kontrolu?.cevap ?? 0]}</p>
        <p>{oturum.ozet?.mesaj ?? `${esAd} ile birlikte doğru yeri buldunuz.`}</p>
        {oturum.ozet && (
          <ul className="ozet-listesi">
            <li>{oturum.ozet.deneme === 1 ? "İlk denemede buldunuz" : `${oturum.ozet.deneme} denemede buldunuz`}</li>
            <li>{oturum.ozet.paylasilan_ipucu} ipucu paylaşıldı</li>
            <li>{sureYaz(oturum.ozet.sure_saniye)}</li>
          </ul>
        )}
        <p>Yol haritanda yeni bir istasyon açıldı.</p>
        {basariEki}
      </section>
    );
  }

  return (
    <section className="adim-karti oyun" aria-labelledby={`oyun-${ben}`}>
      <h3 id={`oyun-${ben}`}>{oyun.ad}</h3>
      <p className="oyun__hedef">{oyun.hedef}</p>

      <p className={`sira-gostergesi${siraBende ? " sira-gostergesi--bende" : ""}`} aria-live="polite">
        {siraBende ? "Sıra sende" : `Sıra ${bulunma(esAd)}. Onun ipucunu bekle.`}
      </p>

      <IpucuIlerlemesi paylasilan={oturum.paylasilan.filter((p) => p.tur === "ipucu").length} toplam={(oturum.benim_ipuclarim?.length ?? 2) * 2} />

      <div className="oyun__ipuclari">
        <h4>Senin ipuçların</h4>
        <ul>
          {(oturum.benim_ipuclarim ?? []).map((ip) => {
            const paylasildi = paylastiklarim.has(ip.metin);
            return (
              <li key={ip.id} className={paylasildi ? "ipucu ipucu--paylasildi" : "ipucu"}>
                <span>{ip.metin}</span>
                <button
                  type="button"
                  className="dugme dugme--kucuk"
                  disabled={!siraBende || paylasildi}
                  onClick={() => onHamle("ipucu_paylas", ip.id)}
                >
                  {paylasildi ? "Paylaşıldı" : "Paylaş"}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="sohbet" aria-label="Paylaşılanlar" aria-live="polite">
        {oturum.paylasilan.length === 0 && <p className="sohbet__bos">Paylaşılan ipuçları burada görünecek.</p>}
        {oturum.paylasilan.map((p, i) => (
          <p key={i} className={`balon${p.ogrenci === ben ? " balon--ben" : ""}`}>
            <span className="balon__kim">{p.ogrenci === ben ? "Sen" : adlar[p.ogrenci]}</span>
            {p.metin}
          </p>
        ))}
      </div>

      {iletisim === "emoji" && <EmojiDugmeleri pasif={!siraBende} onGonder={(m) => onHamle("hazir_cumle", m)} />}

      <div className="hazir-cumleler" aria-label="Hazır cümleler">
        {oyun.hazir_cumleler.map((c) => (
          <button key={c} type="button" className="secim" disabled={!siraBende} onClick={() => onHamle("hazir_cumle", c)}>
            {c}
          </button>
        ))}
      </div>

      <fieldset className="istasyonlar">
        <legend>Hangi istasyon? Birlikte karar verin.</legend>
        <div className="istasyonlar__izgara">
          {oyun.secenekler.map((s, i) => (
            <button
              key={s}
              type="button"
              className={`istasyon${yanlis === i ? " istasyon--degil" : ""}`}
              onClick={() => {
                setSonSecim(i);
                onHamle("anlama_kontrolu", i);
              }}
            >
              {s}
            </button>
          ))}
        </div>
        {yanlis !== null && sonSecim !== null && (
          <p className="nazik-not" role="status">
            Bu istasyon değil. İpuçlarına bir daha bakalım.
          </p>
        )}
      </fieldset>
    </section>
  );
}

/** Sakin ilerleme çubuğu: kaç ipucu paylaşıldı, ne kadar kaldı. Süre baskısı yok. */
function IpucuIlerlemesi({ paylasilan, toplam }: { paylasilan: number; toplam: number }) {
  return (
    <div className="ipucu-ilerlemesi">
      <span className="ipucu-ilerlemesi__yazi">
        {paylasilan} / {toplam} ipucu paylaşıldı
      </span>
      <span className="ilerleme" aria-hidden="true">
        <span className="ilerleme__dolu" style={{ width: `${Math.min(100, (paylasilan / toplam) * 100)}%` }} />
      </span>
    </div>
  );
}

/** Süreyi kısa ve okunur yazar: "1 dk 20 sn". */
export function sureYaz(saniye: number) {
  const dk = Math.floor(saniye / 60);
  const sn = saniye % 60;
  return dk ? `${dk} dk ${sn} sn sürdü` : `${sn} sn sürdü`;
}
