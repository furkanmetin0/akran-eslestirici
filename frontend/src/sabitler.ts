// Uygulama genelindeki sabitler: sayfa adları ve bu cihazı kullanan öğrenci.
export type Sayfa =
  | "kesfet"
  | "oyna"
  | "hazirlik"
  | "etkinlikler"
  | "arkadaslar"
  | "profil"
  | "ogretmen"
  | "teshis";

export const SAYFALAR: Sayfa[] = ["kesfet", "oyna", "hazirlik", "etkinlikler", "arkadaslar", "profil", "ogretmen", "teshis"];

/** Bu cihazda ekranı kullanan öğrenci (demo: Deniz). */
export const BEN = "P7";

/** Her öğrenciye sabit bir avatar rengi (id sırasına göre). */
const AVATAR_RENKLERI = ["#3d7fe6", "#2f9a68", "#7b5ce0", "#ef9d2a", "#ff6b4a", "#1f9bb5", "#d4508a", "#5a6acf"];
export function avatarRengi(id: string) {
  const n = Number(id.replace(/\D/g, "")) || 0;
  return AVATAR_RENKLERI[n % AVATAR_RENKLERI.length];
}
