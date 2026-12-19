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
  kademeli_program: {
    aktif: boolean;
    asama: number;
    tanidik_akranlar: string[];
    ilk_yeni_arkadas?: string | null;
  };
  katilim: {
    tamamlanan_oturum: number;
    mola: number;
    erken_ayrilma: number;
    hazirim?: boolean;
    kesif_tamam?: boolean;
  };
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
  /** İki ayrı cihazdan oynanan oturum; bağlantı koparsa "duraklatildi" olur (ceza değil). */
  canli?: boolean;
  durum?: "devam" | "duraklatildi";
  duraklatmalar?: number;
  tip: "isinma" | "uzman_istasyonu";
  ogrenciler: [string, string];
  odak: Odak | null;
  sira: string;
  adim_no: number;
  paylasilan: { ogrenci: string; metin: string; tur?: "ipucu" | "cumle" }[];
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
  ayrilan?: string | null;
  tesekkurler?: TesekkurKarti[];
  tesekkur_secenekleri?: { id: string; metin: string }[];
}

export interface TesekkurKarti {
  gonderen: string;
  alan: string;
  gonderen_ad: string;
  metin: string;
  zaman: string;
}

export interface Oneri {
  id: string;
  ogrenci: string | null;
  tur: "asama_gecisi" | "anlatici_adayi" | "sinif_geneli" | "sik_mola";
  metin: string;
  dayanak: string;
  /** Yalnızca Aşama 2 → 3 önerisinde: öğretmenin seçebileceği ilk yeni arkadaşlar. */
  yeni_arkadas_adaylari?: YeniArkadasAdayi[];
}

export interface YeniArkadasAdayi {
  id: string;
  ad: string;
  skor: number;
  iki_yonlu: boolean;
  neden: string;
}

/** Öğrencinin panelindeki "Sınıfa açılma" kartı (GET /api/play/class-opening/{id}). */
export interface SinifaAcilma {
  ogrenci: string;
  durum: "programda_degil" | "yolda" | "onay_bekliyor" | "acildi";
  asama: number | null;
  adimlar: { ad: string; deger: number; hedef: number; tamam: boolean }[];
  siradaki?: string;
  aciklama?: string;
  ilk_yeni_arkadas?: { id: string; ad: string } | null;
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
    /** Yalnızca bağlantı durumu; duygu ya da etiket yok. */
    baglanti?: BaglantiDurumu;
  }[];
}

export type BaglantiDurumu = "bagli" | "bekliyor" | "oturumda" | "duraklatildi" | "bagli_degil";
export type Varlik = "cevrimici" | "hazir_bekliyor" | "oturumda" | "bagli_degil";

export interface Davet {
  davet_id: string;
  arkadas: { id: string; ad: string };
  tip: "isinma" | "uzman_istasyonu";
  oyun: string;
  adim_sayisi: number;
  adimlar: string[];
  kaynak: "otomatik" | "kod" | "ogretmen";
  ben_onayladim: boolean;
  arkadas_onayladi: boolean;
}

export interface CanliMesaj {
  no: number;
  ogrenci: string;
  tur: "kalip" | "emoji" | "yazi";
  deger: string;
}

export interface CanliOzet {
  varlik: Varlik;
  metin: string | null;
  davet: Davet | null;
  kapanis: string | null;
  oturum: Oturum | null;
  arkadas: { id: string; ad: string; bagli: boolean } | null;
  mesajlar: CanliMesaj[];
  kaliplar: string[];
  yazi_izni: boolean;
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

export interface RolDaveti {
  durum: "davet" | "dinleyecek" | "hazirlik";
  metin: string;
}

export type BugunPlani =
  | { ogrenci: string; var: false; mesaj: string; kesif?: boolean }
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
      akran_hazirlik: { baslik: string; maddeler: string[] };
      rol_daveti: RolDaveti | null;
      yeni_arkadas: { metin: string; tanit: string } | null;
    };

export interface KararKaydi {
  no: number;
  oneri: Oneri;
  karar: "uygula" | "yok_say";
  gerekce: string | null;
  etki: {
    ogrenci: string;
    eski_asama: number;
    yeni_asama: number;
    yeni_arkadas?: string;
    yeni_arkadas_ad?: string;
  } | null;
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

// ---------- Aşama 0 Keşif ----------

export interface KesifHikayesi {
  ogrenci: string;
  tema: string;
  kareler: { no: number; ikon: "tercih" | "arkadas" | "mola" | "harita"; baslik: string; metin: string }[];
  kesif_tamam: boolean;
  hazirim: boolean;
  sonraki: string;
}

// ---------- Öğretmen paneli: öğrenci kartı (/api/teacher/students/{id}) ----------

export interface AsamaKaydi {
  ogrenci: string;
  eski: number | null;
  yeni: number;
  eski_ad: string | null;
  yeni_ad: string;
  zaman: string;
  kaynak: "ogretmen" | "oneri" | "geri_alma";
  gerekce: string | null;
}

export interface IkiliKaydi {
  id: string;
  tarih: string;
  es: string;
  es_ad: string;
  tip: "isinma" | "uzman_istasyonu";
  tip_adi: string;
  adim: string | null;
  adim_adi: string | null;
  rol: string;
  basarili: boolean;
  mola: number;
  erken_ayrilma: boolean;
  es_ayrildi: boolean;
  not: string | null;
}

export interface OgrenciKarti {
  id: string;
  ad: string;
  skorlar: {
    adim: string;
    ad: string;
    skor: number;
    durum: "acik" | "orta" | "guclu";
    degisim: { eski: number; yeni: number } | null;
  }[];
  gucluler: string[];
  aciklar: string[];
  tercih: { sade_mod: boolean; iletisim: string; ilgi_alani: string };
  katilim: {
    tamamlanan_oturum: number;
    mola: number;
    erken_ayrilma: number;
    hazirim: boolean;
    kesif_tamam: boolean;
    son_oturumlarda_mola: number;
    son_oturumlarda_erken_ayrilma: number;
    anlatici_oldugu: number;
    /** İçinde bulunulan aşamanın başından beri; program dışındaysa null. */
    bu_asamada: { oturum: number; mola: number; erken_ayrilma: number } | null;
  };
  kademeli: {
    aktif: boolean;
    asama: number | null;
    asama_adi: string | null;
    asamalar: { no: number; ad: string; durum: "gecildi" | "burada" | "sirada" }[];
    tanidik: { id: string; ad: string }[];
    gecmis: AsamaKaydi[];
    gecis_kosullari: { ad: string; deger: string; tamam: boolean }[];
    onay: { aile: boolean; ogrenci: boolean; zaman: string } | null;
    akran_onayi: { akranlar: string[]; zaman: string } | null;
  };
  /** Hazırlık köşesi: yalnızca sayılar ve tarih; öğrencinin yazdığı metin yok. */
  hazirlik: HazirlikSayilari;
  ikili_gecmisi: IkiliKaydi[];
  es_ozeti: { es: string; es_ad: string; oturum: number; basarili: number }[];
  oneriler: Oneri[];
  sinif_arkadaslari: { id: string; ad: string }[];
}

// ---------- Hazırlık köşesi ----------

export type HazirlikIstasyonId = "tur" | "isinma" | "kaliplar" | "anlatma";

export interface HazirlikIstasyonu {
  id: HazirlikIstasyonId;
  ad: string;
  aciklama: string;
  sure_dk: number;
  durum: "denendi" | "denenmedi";
}

export interface HazirlikOzeti {
  ogrenci: string;
  ad: string;
  prova_aciklamasi: string;
  istasyonlar: HazirlikIstasyonu[];
  siradaki: HazirlikIstasyonu | null;
  oneriliyor: boolean;
  anlatma_adimlari: { id: string; ad: string; guclu: boolean }[];
}

export interface HazirlikSayilari {
  tur_tamam: boolean;
  isinma: number;
  kalip: number;
  anlatma: number;
  son: string | null;
}

export interface TurAdimi {
  id: string;
  baslik: string;
  metin: string;
  hedef: "ileri" | "sira" | "hazir_cumle" | "emoji" | "mola" | "devam" | "bitir";
}

export interface ProvaMesaji {
  kim: "ogrenci" | "prova";
  tur: "ipucu" | "cumle";
  metin: string;
  ipucu?: string;
}

export interface ProvaOturumu {
  id: string;
  ogrenci: string;
  oyun: { id: string; ad: string; hedef: string; secenekler: string[] };
  hazir_cumleler: string[];
  emoji_cumleleri: string[];
  benim_ipuclarim: { id: string; metin: string }[];
  paylasilan: ProvaMesaji[];
  prova_kalan_ipucu: number;
  sira: "ogrenci" | "prova";
  mola: boolean;
  bitti: boolean;
  basarili: boolean;
  ayrildi: boolean;
  prova_aciklamasi: string;
}

export interface ProvaYaniti {
  oturum: ProvaOturumu;
  prova_hamlesi: ProvaMesaji | null;
  bekle_ms: number;
  mesaj: string | null;
  vurgu: string | null;
}

export type ProvaHamleTuru = "ipucu_paylas" | "hazir_cumle" | "cevap" | "mola" | "devam" | "ayril";

export interface KalipDurumu {
  id: string;
  durum: string;
  soru: string;
  secenekler: string[];
}

export interface KalipSonucu {
  durum: string;
  secilen: { no: number; metin: string; ise_yarar: boolean; aciklama: string };
  ise_yarayanlar: { no: number; metin: string }[];
}

export type AnlatmaSonucu =
  | { tamam: false; mesaj: string }
  | {
      tamam: true;
      geri_bildirim: string;
      arkadasin_sorusu: string;
      ipucu: string | null;
      kaynak: "llm" | "yedek";
      kapanis: string;
    };
