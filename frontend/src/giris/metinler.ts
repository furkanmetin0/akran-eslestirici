// Giriş ekranında görünen kapı adları ve mesajlar tek yerde. Tanı ya da etiket kelimesi kullanılmaz.
import type { Kapi } from "./kimlik";

export const KAPILAR: Record<Kapi, { ad: string; aciklama: string }> = {
  ozel: {
    ad: "Özel birey girişi",
    aciklama: "Adım adım, sakin bir giriş. Her ekranda tek bir iş var.",
  },
  ogrenci: {
    ad: "Öğrenci girişi",
    aciklama: "Sınıf kodu, adın ve resimli şifren tek ekranda.",
  },
};

export const OGRETMEN_GIRISI = "Öğretmen girişi";
export const SINIF_KODU_ORNEK = "KOPRU5";

/** Resimli şifrenin 9 resmi (sunucudaki havuzla aynı id'ler). */
export const RESIMLER: Record<string, { ad: string; simge: string }> = {
  elma: { ad: "Elma", simge: "🍎" },
  balik: { ad: "Balık", simge: "🐟" },
  yildiz: { ad: "Yıldız", simge: "⭐" },
  gunes: { ad: "Güneş", simge: "☀️" },
  kedi: { ad: "Kedi", simge: "🐱" },
  agac: { ad: "Ağaç", simge: "🌳" },
  top: { ad: "Top", simge: "⚽" },
  bulut: { ad: "Bulut", simge: "☁️" },
  kalem: { ad: "Kalem", simge: "✏️" },
};

export const MESAJLAR = {
  kodYok: "Bu sınıf kodunu bulamadık. Öğretmenine sorabilirsin.",
  sunucuYok: "Sunucuya şu an ulaşamıyoruz. Biraz sonra yeniden deneyebilirsin.",
  sifreAciklama: "Resimli şifrendeki 3 resmi sırayla seç.",
};

/** Demo kısayolu: yalnızca geliştirmede ya da ?demo=1 ile görünür. Şifre data/giris.json'daki demo şifresidir. */
export const DEMO_GIRISI = { ogrenciId: "P7", resimler: ["gunes", "agac", "balik"] };

export function demoAcik() {
  return import.meta.env.DEV || new URLSearchParams(window.location.search).get("demo") === "1";
}
