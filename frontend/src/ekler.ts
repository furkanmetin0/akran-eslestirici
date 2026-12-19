// Özel adlara Türkçe ek getirir: Ada'da, Deniz'de, Doruk'ta; Ada'nın, Deniz'in, Doruk'un.

const SESLILER = "aeıioöuü";
const SERT = "fstkçşhp";

function sonSesli(ad: string) {
  const kucuk = ad.toLocaleLowerCase("tr");
  for (let i = kucuk.length - 1; i >= 0; i--) if (SESLILER.includes(kucuk[i])) return kucuk[i];
  return "e";
}

/** Bulunma eki: "Sıra Ada'da", "Sıra Deniz'de", "Sıra Doruk'ta". */
export function bulunma(ad: string) {
  const son = ad.toLocaleLowerCase("tr").slice(-1);
  const sesli = "aıou".includes(sonSesli(ad)) ? "a" : "e";
  const unsuz = SERT.includes(son) ? "t" : "d";
  return `${ad}'${unsuz}${sesli}`;
}

/** Tamlayan eki: "Ada'nın", "Deniz'in", "Doruk'un", "Ömür'ün". */
export function tamlayan(ad: string) {
  const s = sonSesli(ad);
  const ek = "aı".includes(s) ? "ın" : "ei".includes(s) ? "in" : "ou".includes(s) ? "un" : "ün";
  const sesliyleBiter = SESLILER.includes(ad.toLocaleLowerCase("tr").slice(-1));
  return `${ad}'${sesliyleBiter ? "n" : ""}${ek}`;
}
