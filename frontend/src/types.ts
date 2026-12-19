// Backend yanıtlarının tipleri (backend/main.py, oturum.py, ogretmen.py ile aynı).

export type IlgiAlani = "trenler" | "uzay" | "hayvanlar" | "blok_dunyasi";
export type Iletisim = "yazili" | "hazir_cumle" | "emoji" | "sozlu";

export interface TercihProfili {
  sade_mod: boolean;
  yapilandirilmis_sohbet: boolean;
  iletisim: Iletisim;
  ilgi_alani: IlgiAlani;
}

export interface Ogrenci {
  id: string;
  ad: string;
  skorlar: Record<string, number>;
  tercih_profili: TercihProfili;
  kademeli_program: { aktif: boolean; asama: number; tanidik_akranlar: string[] };
  katilim: { tamamlanan_oturum: number; mola: number; erken_ayrilma: number; hazirim?: boolean };
  aciklar: string[];
  gucluler: string[];
}

export interface Adim {
  id: string;
  ad: string;
}

export interface Sinif {
  konu: string;
  adimlar: Adim[];
  ogrenciler: Ogrenci[];
}

export interface Odak {
  adim: string;
  anlatan: string;
  ogrenen: string;
}

export interface Cift {
  ogrenci_a: string;
  ogrenci_b: string;
  skor: number;
  a_ogrenir: string[];
  b_ogrenir: string[];
  karsilikli: boolean;
  kademeli: boolean;
  oturum_tipi: "isinma" | "uzman_istasyonu";
  odak: Odak | null;
  neden: string;
  kontrol_eden: string | null;
}

export interface Secenekli {
  soru: string;
  secenekler: string[];
  ipucu?: string;
}

export interface KopruKarti {
  diyalog: { kim: "anlatan" | "ogrenen"; metin: string }[];
  hazir_cumleler: string[];
  ortak_gorev: Secenekli;
  anlama_kontrolu: Secenekli;
  akran_ipucu: string;
}

export interface Oyun {
  id: string;
  tema: IlgiAlani;
  ad: string;
  hedef: string;
  secenekler: string[];
  hazir_cumleler: string[];
}

export interface Oturum {
  id: string;
  tip: "isinma" | "uzman_istasyonu";
  ogrenciler: [string, string];
  odak: Odak | null;
  sira: string;
  adim_no: number;
  paylasilan: { ogrenci: string; metin: string }[];
  aciklama: string | null;
  anlama_kontrolu: { cevap: number; dogru_mu: boolean } | null;
  ortak_gorev: { ogrenci: string; cevap: number; dogru_mu: boolean } | null;
  ipucu_acildi: boolean;
  mola: string | null;
  bitti: boolean;
  kopru_tasi: boolean;
  yeni_istasyon: boolean;
  kart_kaynagi: "llm" | "yedek" | null;
  oyun?: Oyun;
  kart?: KopruKarti;
  benim_ipuclarim?: { id: string; metin: string }[];
  sinif_koprusu: { tas: number; hedef: number };
  skor_degisimi?: { ogrenci: string; adim: string; eski: number; yeni: number };
  es_karti?: string;
}

export interface Oneri {
  id: string;
  ogrenci: string | null;
  tur: "asama_gecisi" | "anlatici_adayi" | "sinif_geneli";
  metin: string;
  dayanak: string;
}

export interface OgretmenOzeti {
  isi_haritasi: Record<string, number>;
  sinif_koprusu: { tas: number; hedef: number; tamamlandi: boolean };
  oneriler: Oneri[];
  ogrenciler: {
    id: string;
    ad: string;
    skorlar: Record<string, number>;
    asama: number | null;
    katilim: Ogrenci["katilim"];
  }[];
}

export interface Soru {
  id: string;
  adim: string;
  soru: string;
  secenekler: string[];
  model?: { tip: "daire" | "serit"; parca: number; boyali: number };
}

export interface Konu {
  id: string;
  ad: string;
  adimlar: Adim[];
  sorular: Soru[];
}
