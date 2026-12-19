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
  tema?: IlgiAlani;
  ozet?: OturumOzeti;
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

// ---------- Birlikte Oyna (/api/play) ----------

export type AdimDurumu = "tamam" | "aktif" | "sirada" | "atlandi";
export type AkisAdimId = "tercihler" | "isinma" | "ogretmen_karari" | "uzman_istasyonu" | "sinif_koprusu";

export interface Akis {
  ogrenci: string;
  aktif: AkisAdimId;
  adimlar: { id: AkisAdimId; ad: string; durum: AdimDurumu; aciklama: string }[];
  son_oturum: string | null;
}

export interface TercihDegisikligi {
  ogrenci: string;
  alan: string;
  alan_adi: string;
  eski: string;
  yeni: string;
  zaman: string;
}

export interface TercihOzeti {
  ogrenci: string;
  tercih_profili: TercihProfili;
  etkiler: string[];
  asama: number | null;
  hazirim: boolean;
  gecmis: TercihDegisikligi[];
}

export type BugunPlani =
  | { ogrenci: string; var: false; mesaj: string }
  | {
      ogrenci: string;
      var: true;
      es: string;
      es_ad: string;
      oturum_tipi: "isinma" | "uzman_istasyonu";
      baslik: string;
      sure_dakika: number;
      adimlar: string[];
      odak: Odak | null;
      neden: string;
      guvence: string;
    };

export interface KararKaydi {
  no: number;
  oneri: Oneri;
  karar: "uygula" | "yok_say";
  gerekce: string | null;
  etki: { ogrenci: string; eski_asama: number; yeni_asama: number } | null;
  zaman: string;
  geri_alindi: boolean;
}

export interface KararOzeti {
  ogrenci: string;
  durum: "bekliyor" | "onaylandi" | "ertelendi" | "gerekmiyor";
  mesaj: string;
  asama: number | null;
  bekleyen: Oneri[];
  son_karar: KararKaydi | null;
  gecmis: KararKaydi[];
}

export interface KopruTasi {
  no: number;
  anlatan: string;
  ogrenen: string;
  anlatan_ad: string;
  ogrenen_ad: string;
  adim: string;
  adim_adi: string;
  tarih: string;
}

export interface KopruDurumu {
  tas: number;
  hedef: number;
  tamamlandi: boolean;
  kalan: number;
  mesaj: string;
  taslar: KopruTasi[];
  adim_dagilimi: Record<string, number>;
  katki_veren_ogrenci: number;
}

export interface OturumOzeti {
  deneme?: number;
  paylasilan_ipucu?: number;
  iki_taraf_paylasti?: boolean;
  adim_adi?: string;
  ortak_gorev_deneme?: number;
  anlama_deneme?: number;
  ilk_denemede?: boolean;
  tas_no?: number;
  sure_saniye: number;
  mesaj: string;
}

// ---------- Adım rehberi (/api/play/steps/{adim}) ----------

export interface TercihlerCanli {
  ogrenciler: {
    id: string;
    ad: string;
    tercih: { sade_mod: boolean; iletisim: string; ilgi_alani: string };
    etkiler: string[];
  }[];
  plan: BugunPlani | null;
}

export interface IsinmaCanli {
  tema: string;
  oyunlar: { id: string; tema: IlgiAlani; ad: string; hedef: string }[];
  tum_dunyalar: Record<string, number>;
  oturum: {
    oyun: string;
    bitti: boolean;
    paylasilan_ipucu: number;
    toplam_ipucu: number;
    deneme: number;
    sira: string;
  } | null;
}

export interface OgretmenKarariCanli {
  kosullar: { ad: string; deger: string; tamam: boolean }[];
  ozet: Omit<KararOzeti, "gecmis">;
  gecmis: KararKaydi[];
}

export interface UzmanCanli {
  odak: {
    adim: string;
    adim_adi: string;
    anlatan: string;
    anlatan_skor: number;
    ogrenen: string;
    ogrenen_skor: number;
    iki_yonlu: boolean;
  } | null;
  oturum: {
    bitti: boolean;
    kart_kaynagi: "llm" | "yedek" | null;
    asamalar: { ad: string; tamam: boolean }[];
    skor_degisimi?: { ogrenci: string; adim: string; eski: number; yeni: number };
  } | null;
}

interface RehberOrtak {
  no: number;
  ad: string;
  sure: string;
  amac: string;
  roller: { kim: string; ne: string }[];
  kurallar: string[];
  ogretmene_not: string;
  durum: AdimDurumu;
  durum_aciklamasi: string;
  es: string | null;
}

export type AdimRehberi = RehberOrtak &
  (
    | { id: "tercihler"; canli: TercihlerCanli }
    | { id: "isinma"; canli: IsinmaCanli }
    | { id: "ogretmen_karari"; canli: OgretmenKarariCanli }
    | { id: "uzman_istasyonu"; canli: UzmanCanli }
    | { id: "sinif_koprusu"; canli: KopruDurumu }
  );
