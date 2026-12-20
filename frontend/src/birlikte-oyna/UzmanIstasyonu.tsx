import { useState } from "react";
import type { HamleTuru } from "../api";
import type { Iletisim, Oturum } from "../types";
import { EmojiDugmeleri } from "./EmojiDugmeleri";
import { TesekkurKarti } from "./TesekkurKarti";
import { skorYaz } from "../components/Visuals";
import { bulunma, tamlayan } from "../ekler";
import { sureYaz } from "./IsinmaOyunu";

/** Aşama 2 ve sonrası: Uzman istasyonu. Güçlü adımında anlatan öğrenci "uzman" olur. */
export function UzmanIstasyonu({
  oturum,
  ben,
  adlar,
  adimAdlari,
  iletisim,
  onHamle,
  onYenile,
}: {
  oturum: Oturum;
  ben: string;
  adlar: Record<string, string>;
  adimAdlari: Record<string, string>;
  iletisim: Iletisim;
  onHamle: (tur: HamleTuru, deger?: string | number) => void;
  onYenile: () => void;
}) {
  const yazili = iletisim === "yazili";
  const sozlu = iletisim === "sozlu";
  const kart = oturum.kart!;
  const odak = oturum.odak!;
  const anlatanBen = odak.anlatan === ben;
  const anlatanAd = adlar[odak.anlatan];
  const ogrenenAd = adlar[odak.ogrenen];
  const adimAd = adimAdlari[odak.adim];
  const siraBende = oturum.sira === ben;
  const [taslak, setTaslak] = useState("");

  const tamamlanan = (oturum.aciklama ? 1 : 0) + (oturum.adim_no - 1) + (oturum.ortak_gorev?.dogru_mu ? 1 : 0);
  const aktifHamle = Math.min(tamamlanan, kart.diyalog.length - 1);

  if (oturum.bitti) {
    const d = oturum.skor_degisimi;
    return (
      <section className="adim-karti adim-karti--basari" aria-live="polite">
        <h3>Köprü taşı kazandınız</h3>
        <p>
          {anlatanBen
            ? `Anlattıkların işe yaradı: ${ogrenenAd} soruyu doğru cevapladı.`
            : `${tamlayan(anlatanAd)} anlatımıyla soruyu doğru cevapladın.`}
        </p>
        {d && (
          <p className="skor-degisimi">
            {adlar[d.ogrenci]}, {adimAd}: {skorYaz(d.eski)} → {skorYaz(d.yeni)}
          </p>
        )}
        <TesekkurKarti oturum={oturum} ben={ben} esAd={anlatanBen ? ogrenenAd : anlatanAd} onGonderildi={onYenile} />
        {oturum.ozet && (
          <ul className="ozet-listesi">
            <li>
              {oturum.ozet.ilk_denemede ? "Soru ilk denemede doğru" : `Soru ${oturum.ozet.anlama_deneme}. denemede doğru`}
            </li>
            <li>Ortak görev: {oturum.ozet.ortak_gorev_deneme} deneme</li>
            <li>{sureYaz(oturum.ozet.sure_saniye)}</li>
          </ul>
        )}
        <p>
          {oturum.ozet?.tas_no ? `Taşınız köprünün ${oturum.ozet.tas_no}. taşı oldu.` : "Taşınız sınıfın ortak köprüsüne eklendi."}
        </p>
      </section>
    );
  }

  return (
    <section className="adim-karti istasyon-karti" aria-labelledby={`uzman-${ben}`}>
      <div className="istasyon-karti__ust">
        <h3 id={`uzman-${ben}`}>Uzman istasyonu: {adimAd}</h3>
        <span className={`kaynak kaynak--${oturum.kart_kaynagi}`}>
          {oturum.kart_kaynagi === "llm" ? "Kartı yapay zekâ hazırladı" : "Hazır kart"}
        </span>
      </div>

      {anlatanBen ? (
        <p className="rozet">
          <span className="rozet__isaret" aria-hidden="true" />
          Uzman rozeti: bu adımı sen anlatıyorsun
        </p>
      ) : (
        <p className="rol-notu">Bu adımı {anlatanAd} anlatıyor. Sen dinleyip soru sorabilirsin.</p>
      )}

      <p className={`sira-gostergesi${siraBende ? " sira-gostergesi--bende" : ""}`} aria-live="polite">
        {siraBende ? "Sıra sende" : `Sıra ${bulunma(adlar[oturum.sira])}`}
      </p>

      <ol className="diyalog" aria-label="Konuşma adımları">
        {kart.diyalog.map((h, i) => (
          <li
            key={i}
            className={`diyalog__hamle${i === aktifHamle ? " diyalog__hamle--aktif" : ""}${i < aktifHamle ? " diyalog__hamle--bitti" : ""}`}
            aria-current={i === aktifHamle ? "step" : undefined}
          >
            <span className="diyalog__kim">{h.kim === "anlatan" ? anlatanAd : ogrenenAd}</span>
            {h.metin}
          </li>
        ))}
      </ol>

      {anlatanBen && !oturum.aciklama && (
        <form
          className="aciklama-formu"
          onSubmit={(e) => {
            e.preventDefault();
            if (taslak.trim()) onHamle("aciklama", taslak.trim());
          }}
        >
          {sozlu && (
            <div className="sozlu-anlatim">
              <p>
                Kartı izleyerek {ogrenenAd} adlı arkadaşına konuşarak anlat. Bitirince aşağıdaki düğmeye bas; istersen
                kısa bir not da yazabilirsin.
              </p>
              <button
                type="button"
                className="dugme dugme--ana"
                disabled={!siraBende}
                onClick={() => onHamle("aciklama", "(Sözlü olarak anlattı.)" + (taslak.trim() ? ` Not: ${taslak.trim()}` : ""))}
              >
                Sözlü anlattım
              </button>
            </div>
          )}
          <label htmlFor={`aciklama-${ben}`}>
            {yazili ? "Açıklamanı kendi cümlelerinle yaz" : sozlu ? "Kısa not (isteğe bağlı)" : "Söylediğini kısaca buraya da yaz"}
          </label>
          <textarea
            id={`aciklama-${ben}`}
            rows={3}
            value={taslak}
            onChange={(e) => setTaslak(e.target.value)}
            placeholder="Örneğin: Payları aynıysa, paydası küçük olan kesir daha büyüktür."
          />
          {!sozlu && (
            <button type="submit" className="dugme dugme--ana" disabled={!taslak.trim() || !siraBende}>
              Açıklamayı gönder
            </button>
          )}
        </form>
      )}

      {oturum.aciklama && (
        <p className="balon balon--aciklama">
          <span className="balon__kim">{anlatanBen ? "Senin açıklaman" : `${anlatanAd} şunu yazdı`}</span>
          {oturum.aciklama}
        </p>
      )}

      {oturum.paylasilan.length > 0 && (
        <div className="sohbet sohbet--kisa" aria-live="polite">
          {oturum.paylasilan.map((p, i) => (
            <p key={i} className={`balon${p.ogrenci === ben ? " balon--ben" : ""}`}>
              <span className="balon__kim">{p.ogrenci === ben ? "Sen" : adlar[p.ogrenci]}</span>
              {p.metin}
            </p>
          ))}
        </div>
      )}

      {oturum.aciklama && iletisim === "emoji" && (
        <EmojiDugmeleri pasif={!siraBende} onGonder={(m) => onHamle("hazir_cumle", m)} />
      )}

      {oturum.aciklama && (
        <div className="dugme-sirasi">
          {kart.hazir_cumleler.map((c) => (
            <button key={c} type="button" className="secim" disabled={!siraBende} onClick={() => onHamle("hazir_cumle", c)}>
              {c}
            </button>
          ))}
          {siraBende && (
            <button type="button" className="dugme dugme--kucuk" onClick={() => onHamle("sira_gec")}>
              Sırayı arkadaşıma ver
            </button>
          )}
        </div>
      )}

      {oturum.aciklama && (
        <fieldset className="soru-kutusu">
          <legend>Birlikte çözün (yaklaşık 60 saniye)</legend>
          <p>{kart.ortak_gorev.soru}</p>
          <div className="secim-dugmeleri">
            {kart.ortak_gorev.secenekler.map((s, i) => (
              <button
                key={s}
                type="button"
                className={`secim${oturum.ortak_gorev?.cevap === i ? (oturum.ortak_gorev.dogru_mu ? " secim--dogru" : " secim--degil") : ""}`}
                onClick={() => onHamle("ortak_gorev", i)}
                disabled={!!oturum.ortak_gorev?.dogru_mu}
              >
                {s}
              </button>
            ))}
          </div>
          {oturum.ortak_gorev && (
            <p className="nazik-not" role="status">
              {oturum.ortak_gorev.dogru_mu ? "Doğru. Birlikte çözdünüz." : "Bu değil. Bir daha birlikte düşünün."}
            </p>
          )}
        </fieldset>
      )}

      {!anlatanBen && oturum.aciklama && (
        <fieldset className="soru-kutusu soru-kutusu--kontrol">
          <legend>Senin sorun</legend>
          <p>{kart.anlama_kontrolu.soru}</p>
          <div className="secim-dugmeleri">
            {kart.anlama_kontrolu.secenekler.map((s, i) => (
              <button
                key={s}
                type="button"
                className={`secim${oturum.anlama_kontrolu?.cevap === i && !oturum.anlama_kontrolu.dogru_mu ? " secim--degil" : ""}`}
                onClick={() => onHamle("anlama_kontrolu", i)}
              >
                {s}
              </button>
            ))}
          </div>
          {oturum.ipucu_acildi && kart.anlama_kontrolu.ipucu && (
            <p className="nazik-not" role="status">
              İpucu: {kart.anlama_kontrolu.ipucu}
            </p>
          )}
        </fieldset>
      )}

      {anlatanBen && oturum.aciklama && (
        <p className="bekleme-notu">{ogrenenAd} kısa bir soruyu cevaplayacak. Doğru olursa köprü taşı kazanırsınız.</p>
      )}

      {kart.akran_ipucu && (
        <aside className="iletisim-ipucu">
          <strong>İyi anlatıcı, iyi dinleyici:</strong> {kart.akran_ipucu}
        </aside>
      )}
    </section>
  );
}
