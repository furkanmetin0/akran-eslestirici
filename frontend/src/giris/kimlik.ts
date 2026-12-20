// Bu cihazda (bu sekmede) kim giriş yaptı. Token sessionStorage'da durur: her sekme ve cihaz ayrı kişi olabilir.
import { useSyncExternalStore } from "react";

export type Kapi = "ozel" | "ogrenci";

export interface Kimlik {
  token: string;
  rol: "ogrenci" | "ogretmen";
  /** Öğrencide kendi id'si; öğretmende "Öğrenci gibi gör" ile bakılan öğrenci. */
  ogrenciId: string;
  ad: string;
  kapi: Kapi | null;
}

const ANAHTAR = "kopruacik-kimlik";
/** Öğretmen girişinde başlangıçta bakılan öğrenci (demo: Deniz). */
export const VARSAYILAN_OGRENCI = "P7";

function oku(): Kimlik | null {
  try {
    const ham = window.sessionStorage.getItem(ANAHTAR);
    return ham ? (JSON.parse(ham) as Kimlik) : null;
  } catch {
    return null;
  }
}

let simdiki: Kimlik | null = oku();
const dinleyiciler = new Set<() => void>();

function yay() {
  for (const d of dinleyiciler) d();
}

export function kimlikAl() {
  return simdiki;
}

export function kimlikAyarla(k: Kimlik | null) {
  simdiki = k;
  try {
    if (k) window.sessionStorage.setItem(ANAHTAR, JSON.stringify(k));
    else window.sessionStorage.removeItem(ANAHTAR);
  } catch {
    /* depolama kapalı: giriş yalnızca bu sayfa açıkken geçerli */
  }
  yay();
}

/** Token değişti (ör. öğretmen demoyu sıfırladı ve yeni token aldı). */
export function tokenYenile(token: string) {
  if (simdiki) kimlikAyarla({ ...simdiki, token });
}

/** Öğretmen "Öğrenci gibi gör" seçiciyle başka bir öğrencinin ekranına bakar. */
export function ogrenciGibiGor(ogrenciId: string, ad: string) {
  if (simdiki?.rol === "ogretmen") kimlikAyarla({ ...simdiki, ogrenciId, ad: simdiki.ad || ad });
}

function abone(d: () => void) {
  dinleyiciler.add(d);
  return () => dinleyiciler.delete(d);
}

export function useKimlik() {
  const kimlik = useSyncExternalStore(abone, kimlikAl, kimlikAl);
  return {
    kimlik,
    /** Sayfalar yalnızca giriş yapılmışken açılır; bu yüzden her zaman dolu. */
    ogrenciId: kimlik?.ogrenciId ?? VARSAYILAN_OGRENCI,
    ogretmen: kimlik?.rol === "ogretmen",
    ozel: kimlik?.kapi === "ozel",
  };
}

/** Çıkış: sunucudaki token silinir (istenirse) ve giriş ekranına dönülür. */
export function cikisYap(sunucuya = true) {
  const token = simdiki?.token;
  kimlikAyarla(null);
  if (sunucuya && token) {
    fetch("/api/auth/logout", { method: "POST", headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
  }
}
