import { useState } from "react";
import { EmojiDugmeleri } from "../birlikte-oyna/EmojiDugmeleri";
import type { CanliMesaj, TercihProfili } from "../types";

/**
 * Oturum içi iletişim, öğrencinin tercihine göre: hazır cümle, emoji, yazarak (yalnızca öğretmen
 * izin verdiyse, en çok 80 harf) ya da konuşarak (sesli görüşme yok: öğretmene haber verilir).
 */
export function MesajKutusu({
  ben,
  adlar,
  iletisim,
  kaliplar,
  yaziIzni,
  mesajlar,
  pasif,
  onGonder,
}: {
  ben: string;
  adlar: Record<string, string>;
  iletisim: TercihProfili["iletisim"];
  kaliplar: string[];
  yaziIzni: boolean;
  mesajlar: CanliMesaj[];
  pasif: boolean;
  onGonder: (tur: "kalip" | "emoji" | "yazi", deger: string) => void;
}) {
  const [yazi, setYazi] = useState("");
  const kalipDugmeleri = (
    <div className="kalip-dugmeleri" role="group" aria-label="Hazır cümleler">
      {kaliplar.map((k) => (
        <button key={k} type="button" className="dugme dugme--kucuk" disabled={pasif} onClick={() => onGonder("kalip", k)}>
          {k}
        </button>
      ))}
    </div>
  );

  return (
    <section className="mesaj-kutusu yuzey" aria-labelledby="mesaj-baslik">
      <h3 id="mesaj-baslik">Arkadaşına yaz</h3>
      {mesajlar.length > 0 && (
        <ol className="mesaj-kutusu__liste" aria-live="polite">
          {mesajlar.slice(-5).map((m) => (
            <li key={m.no} className={m.ogrenci === ben ? "mesaj--ben" : "mesaj--o"}>
              <b>{m.ogrenci === ben ? "Sen" : adlar[m.ogrenci]}:</b> {m.deger}
            </li>
          ))}
        </ol>
      )}

      {iletisim === "emoji" && <EmojiDugmeleri pasif={pasif} onGonder={(m) => onGonder("emoji", m)} />}
      {iletisim === "hazir_cumle" && kalipDugmeleri}
      {iletisim === "sozlu" && (
        <>
          <p className="aciklama-metni">Sesli konuşmak için öğretmenine haber ver. Bu arada hazır cümleleri kullanabilirsin.</p>
          {kalipDugmeleri}
        </>
      )}
      {iletisim === "yazili" &&
        (yaziIzni ? (
          <form
            className="mesaj-kutusu__yazi"
            onSubmit={(e) => {
              e.preventDefault();
              if (!yazi.trim()) return;
              onGonder("yazi", yazi.trim());
              setYazi("");
            }}
          >
            <label className="gorunmez" htmlFor="canli-yazi">
              Kısa bir cümle yaz
            </label>
            <input
              id="canli-yazi"
              value={yazi}
              maxLength={80}
              onChange={(e) => setYazi(e.target.value)}
              placeholder="Kısa bir cümle (en çok 80 harf)"
              disabled={pasif}
            />
            <button type="submit" className="dugme dugme--kucuk" disabled={pasif || !yazi.trim()}>
              Gönder
            </button>
          </form>
        ) : (
          kalipDugmeleri
        ))}
    </section>
  );
}
