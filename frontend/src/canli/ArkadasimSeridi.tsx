import { Avatar } from "../components/Avatar";
import { bulunma } from "../ekler";
import type { CanliMesaj, Oturum } from "../types";

/**
 * Arkadaşım şeridi: arkadaşın adı, bağlantısı, sıranın kimde olduğu ve son gönderdiği cümle.
 * Arkadaşın ekranının kopyası gösterilmez.
 */
export function ArkadasimSeridi({
  ben,
  arkadas,
  oturum,
  mesajlar,
}: {
  ben: string;
  arkadas: { id: string; ad: string; bagli: boolean };
  oturum: Oturum | null;
  mesajlar: CanliMesaj[];
}) {
  const son = [...mesajlar].reverse().find((m) => m.ogrenci === arkadas.id);
  const sira =
    oturum && !oturum.bitti ? (oturum.sira === ben ? "Sıra sende" : `Sıra ${bulunma(arkadas.ad)}`) : null;
  return (
    <aside className="arkadasim-seridi yuzey" aria-label="Arkadaşım">
      <Avatar id={arkadas.id} ad={arkadas.ad} boyut={48} />
      <div className="arkadasim-seridi__metin">
        <p className="arkadasim-seridi__ad">
          {arkadas.ad}
          <span className={`baglanti-noktasi baglanti-noktasi--${arkadas.bagli ? "acik" : "kapali"}`} />
          <span className="gorunmez">{arkadas.bagli ? "bağlı" : "bağlı değil"}</span>
        </p>
        {sira && <p className={`arkadasim-seridi__sira${oturum?.sira === ben ? " arkadasim-seridi__sira--ben" : ""}`}>{sira}</p>}
      </div>
      {son && (
        <p className="arkadasim-seridi__son" aria-live="polite">
          <span className="gorunmez">{arkadas.ad} dedi ki: </span>“{son.deger}”
        </p>
      )}
    </aside>
  );
}
