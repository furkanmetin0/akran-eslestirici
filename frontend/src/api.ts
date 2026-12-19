// Backend ile konuşan tek dosya. Vite geliştirme sunucusu /api isteklerini FastAPI'ye yönlendirir.
import type {
  AdimRehberi,
  AnlatmaSonucu,
  HazirlikOzeti,
  KalipDurumu,
  KalipSonucu,
  ProvaHamleTuru,
  ProvaOturumu,
  ProvaYaniti,
  TurAdimi,
  KesifHikayesi,
  SinifaAcilma,
  OgrenciKarti,
  AkisAdimId,
  Akis,
  BugunPlani,
  BaglantiDurumu,
  CanliMesaj,
  CanliOzet,
  Cift,
  KararKaydi,
  KararOzeti,
  KopruDurumu,
  TercihOzeti,
  Konu,
  OgretmenOzeti,
  Ogrenci,
  Oturum,
  Sinif,
  TercihProfili,
} from "./types";

import { cikisYap, kimlikAl } from "./giris/kimlik";
import type { Kapi } from "./giris/kimlik";

export class ApiHatasi extends Error {
  constructor(
    message: string,
    public durum: number,
  ) {
    super(message);
  }
}

async function istek<T>(yol: string, secenek?: { method?: string; body?: unknown }): Promise<T> {
  const basliklar: Record<string, string> = {};
  if (secenek?.body !== undefined) basliklar["Content-Type"] = "application/json";
  const token = kimlikAl()?.token;
  if (token) basliklar.Authorization = `Bearer ${token}`;
  const yanit = await fetch(`/api${yol}`, {
    method: secenek?.method ?? "GET",
    headers: basliklar,
    body: secenek?.body !== undefined ? JSON.stringify(secenek.body) : undefined,
  });
  // Token geçersizse (sunucu yeniden başladı ya da demo sıfırlandı) giriş ekranına dönülür.
  if (yanit.status === 401 && token && !yol.startsWith("/auth/")) cikisYap(false);
  if (!yanit.ok) {
    let mesaj = `Sunucu ${yanit.status} döndü`;
    try {
      const veri = await yanit.json();
      if (typeof veri.detail === "string") mesaj = veri.detail;
    } catch {
      /* yanıt JSON değil */
    }
    throw new ApiHatasi(mesaj, yanit.status);
  }
  return yanit.json() as Promise<T>;
}

export type HamleTuru =
  | "ipucu_paylas"
  | "hazir_cumle"
  | "sira_gec"
  | "aciklama"
  | "ortak_gorev"
  | "anlama_kontrolu"
  | "mola"
  | "devam"
  | "ayril";

export interface GirisYaniti {
  token: string;
  rol: "ogrenci";
  ogrenci_id: string;
  ad: string;
  kapi: Kapi;
  sade_gorunum_varsayilan: boolean;
}

export interface SinifListesiOgesi {
  id: string;
  ad: string;
  avatar_rengi: string;
}

export const api = {
  // Giriş (/api/auth). Öğrenci listesi iki kapıda da aynıdır.
  sinifListesi: (kod: string) =>
    istek<SinifListesiOgesi[]>(`/auth/classes/${encodeURIComponent(kod.trim())}/students`),
  resimHavuzu: () => istek<string[]>("/auth/picture-pool"),
  giris: (sinif_kodu: string, ogrenci_id: string, resimler: string[], kapi: Kapi) =>
    istek<GirisYaniti>("/auth/login", { method: "POST", body: { sinif_kodu, ogrenci_id, resimler, kapi } }),
  ogretmenGirisi: (pin: string) =>
    istek<{ token: string; rol: "ogretmen" }>("/auth/teacher-login", { method: "POST", body: { pin } }),
  cikis: () => istek<{ ok: boolean }>("/auth/logout", { method: "POST" }),

  saglik: () => istek<{ durum: string; llm?: boolean; surum?: string }>("/saglik"),
  sinif: () => istek<Sinif>("/class"),
  konu: () => istek<Konu>("/topic"),
  ogrenci: (id: string) => istek<Ogrenci>(`/students/${id}`),
  tercihKaydet: (id: string, tercih: TercihProfili) =>
    istek<TercihProfili>(`/students/${id}/preferences`, { method: "PUT", body: tercih }),
  hazirim: (id: string, hazirim = true) =>
    istek(`/students/${id}/ready`, { method: "PUT", body: { hazirim } }),
  teshis: (cevaplar: Record<string, number>, ad: string) =>
    istek<Ogrenci>("/diagnose", { method: "POST", body: { cevaplar, ad } }),
  eslestir: (ogrenciId?: string) =>
    istek<{ ciftler: Cift[]; eslesmeyen: string[] }>("/match", {
      method: "POST",
      body: ogrenciId ? { ogrenci_id: ogrenciId } : {},
    }),
  oturumAc: (a: string, b: string) =>
    istek<Oturum>("/sessions", { method: "POST", body: { ogrenci_a: a, ogrenci_b: b } }),
  oturum: (id: string, ogrenci: string) =>
    istek<Oturum>(`/sessions/${id}?ogrenci=${encodeURIComponent(ogrenci)}`),
  hamle: (id: string, ogrenci: string, tur: HamleTuru, deger?: string | number) =>
    istek<Oturum>(`/sessions/${id}`, { method: "POST", body: { ogrenci, tur, deger } }),
  ogretmen: () => istek<OgretmenOzeti>("/teacher/overview"),
  oneriKarari: (id: string, karar: "uygula" | "yok_say", yeniArkadas?: string) =>
    istek(`/teacher/suggestions/${id}`, { method: "POST", body: { karar, yeni_arkadas: yeniArkadas } }),
  sifirla: () => istek<{ ok: boolean; token?: string }>("/reset", { method: "POST" }),

  // Birlikte Oyna: beş adımın uçları (backend/birlikte_oyna/router.py)
  akis: (id: string) => istek<Akis>(`/play/flow/${id}`),
  tercihOzeti: (id: string) => istek<TercihOzeti>(`/play/preferences/${id}`),
  plan: (id: string, es?: string) =>
    istek<BugunPlani>(`/play/plan/${id}${es ? `?es=${encodeURIComponent(es)}` : ""}`),
  kararOzeti: (id: string) => istek<KararOzeti>(`/play/decisions?ogrenci=${encodeURIComponent(id)}`),
  kararVer: (oneriId: string, karar: "uygula" | "yok_say", gerekce?: string, yeniArkadas?: string) =>
    istek<{ kayit: KararKaydi }>(`/play/decisions/${oneriId}`, {
      method: "POST",
      body: { karar, gerekce, yeni_arkadas: yeniArkadas },
    }),
  kararGeriAl: () => istek<KararKaydi>("/play/decisions/undo", { method: "POST" }),
  kopru: () => istek<KopruDurumu>("/play/bridge"),
  rehber: (adim: AkisAdimId, ogrenci: string) =>
    istek<AdimRehberi>(`/play/steps/${adim}?ogrenci=${encodeURIComponent(ogrenci)}`),
  // Kademeli köprü: öğrencinin düğmeleri
  hazirimBildir: (id: string, hazirim = true) =>
    istek<Ogrenci["katilim"]>(`/play/ready/${id}`, { method: "PUT", body: { hazirim } }),
  kesif: (id: string) => istek<KesifHikayesi>(`/play/discovery/${id}`),
  kesifTamam: (id: string) => istek<KesifHikayesi>(`/play/discovery/${id}/complete`, { method: "POST" }),
  rolTercihi: (id: string, dinlemek: boolean) =>
    istek<{ dinlemek: boolean }>(`/play/role/${id}`, { method: "PUT", body: { dinlemek } }),
  // Sınıfa açılma (Aşama 2 → 3) ve öğrencinin önceki aşamaya dönüşü
  sinifaAcilma: (id: string) => istek<SinifaAcilma>(`/play/class-opening/${id}`),
  oncekiAsamayaDon: (id: string) => istek<SinifaAcilma>(`/play/stage/${id}/back`, { method: "POST" }),
  tesekkur: (oturumId: string, ogrenci: string, secenek: string) =>
    istek<Oturum>(`/play/sessions/${oturumId}/thanks`, { method: "POST", body: { ogrenci, secenek } }),

  // Öğretmen paneli: öğrenci kartı ve kademeli program yönetimi
  ogrenciKarti: (id: string) => istek<OgrenciKarti>(`/teacher/students/${id}`),
  programAyarla: (
    id: string,
    aktif: boolean,
    secenek: { gerekce?: string; aile_onayi?: boolean; ogrenci_onayi?: boolean } = {},
  ) => istek<OgrenciKarti>(`/teacher/students/${id}/program`, { method: "PUT", body: { aktif, ...secenek } }),
  tanidikAyarla: (id: string, akranlar: string[], akran_onayi: boolean) =>
    istek<OgrenciKarti>(`/teacher/students/${id}/familiar`, { method: "PUT", body: { akranlar, akran_onayi } }),
  asamaAdim: (id: string, yon: "ileri" | "geri", gerekce?: string) =>
    istek<OgrenciKarti>(`/teacher/students/${id}/stage`, { method: "POST", body: { yon, gerekce } }),

  demoAtla: (adim: AkisAdimId, ogrenci: string) =>
    istek<{ hedef: AkisAdimId; oturum: string | null }>(`/play/demo/jump/${adim}`, {
      method: "POST",
      body: { ogrenci },
    }),

  // Canlı oyun (/api/live): WebSocket açılamazsa yoklama yedeği; öğretmen araçları.
  canliBen: () => istek<CanliOzet>("/live/me"),
  canliHazir: (hazir: boolean) => istek<CanliOzet>("/live/ready", { method: "POST", body: { hazir } }),
  canliDavet: (id: string, kabul: boolean) =>
    istek<CanliOzet>(`/live/invites/${id}`, { method: "POST", body: { kabul } }),
  canliKod: () => istek<{ kod: string }>("/live/code", { method: "POST" }),
  canliKodaKatil: (kod: string) => istek<CanliOzet>(`/live/code/${encodeURIComponent(kod)}`, { method: "POST" }),
  canliMesaj: (oturum_id: string, tur: string, deger: string) =>
    istek<CanliMesaj>("/live/messages", { method: "POST", body: { oturum_id, tur, deger } }),
  canliSinif: () => istek<{ id: string; ad: string; baglanti: BaglantiDurumu }[]>("/live/class"),
  canliEsle: (a: string, b: string) =>
    istek<{ davet_id: string; oyun: string }>("/live/pair", { method: "POST", body: { a, b } }),
  serbestYazi: (a: string, b: string, izin: boolean) =>
    istek<{ izin: boolean }>("/live/free-text", { method: "PUT", body: { a, b, izin } }),

  // Hazırlık köşesi (/api/prep). Anlatma provasındaki metin yalnızca istekte gider; saklanmaz.
  hazirlik: (ogrenci: string) => istek<HazirlikOzeti>(`/prep/${ogrenci}`),
  hazirlikTuru: () => istek<TurAdimi[]>("/prep/tour"),
  hazirlikTurTamam: (ogrenci: string) =>
    istek<HazirlikOzeti>(`/prep/${ogrenci}/tour/complete`, { method: "POST" }),
  provaAc: (ogrenci: string) => istek<ProvaOturumu>(`/prep/${ogrenci}/warmup`, { method: "POST" }),
  provaHamle: (id: string, tur: ProvaHamleTuru, deger?: string | number) =>
    istek<ProvaYaniti>(`/prep/warmup/${id}`, { method: "POST", body: { tur, deger } }),
  kaliplar: () => istek<KalipDurumu[]>("/prep/phrases"),
  kalipBaslat: (ogrenci: string) =>
    istek<{ tur: string }>(`/prep/${ogrenci}/phrases/start`, { method: "POST" }),
  kalipSec: (ogrenci: string, tur: string, durum: string, secim: number) =>
    istek<KalipSonucu>(`/prep/${ogrenci}/phrases`, { method: "POST", body: { tur, durum, secim } }),
  anlat: (ogrenci: string, adim: string, metin: string) =>
    istek<AnlatmaSonucu>(`/prep/${ogrenci}/explain`, { method: "POST", body: { adim, metin } }),
};
