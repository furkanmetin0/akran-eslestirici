import { avatarRengi } from "../sabitler";

/** Tasarımdaki karakter çizimleri. Çizimi olmayan öğrenci için baş harfli renkli daire. */
const CIZIMLER: Record<string, string> = {
  P1: "/cizimler/ada.jpg",
  P2: "/cizimler/baran.jpg",
  P3: "/cizimler/cemre.jpg",
  P4: "/cizimler/doruk.jpg",
  P7: "/cizimler/deniz.jpg",
};

export function Avatar({ id, ad, boyut = 52 }: { id: string; ad: string; boyut?: number }) {
  const cizim = CIZIMLER[id];
  const stil = { width: boyut, height: boyut };
  if (cizim) {
    return <img className="karakter" src={cizim} alt={`${ad} çizimi`} style={stil} width={boyut} height={boyut} />;
  }
  return (
    <span
      className="karakter karakter--harf"
      style={{ ...stil, background: avatarRengi(id), fontSize: boyut * 0.42 }}
      aria-hidden="true"
    >
      {ad.slice(0, 1)}
    </span>
  );
}
