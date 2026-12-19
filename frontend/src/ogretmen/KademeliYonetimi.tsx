import { useEffect, useState } from "react";
import { api } from "../api";
import type { OgrenciKarti } from "../types";

const SAAT = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const GUN = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long" });
const KAYNAK: Record<string, string> = { ogretmen: "Öğretmen", oneri: "Öneri onaylandı", geri_alma: "Geri alındı", ogrenci: "Öğrenci döndü" };
const EN_FAZLA = 3;

/**
 * Kademeli köprü yönetimi (öğrenci kartının içinde):
 * aşama çizelgesi, geçiş koşulları, önceki/sonraki aşama, programa alma/çıkarma (aile ve öğrenci onayıyla),
 * tanıdık akran grubu (akran onayıyla), aşama geçmişi.
 */
export function KademeliYonetimi({
  kart,
  onGuncellendi,
}: {
  kart: OgrenciKarti;
  onGuncellendi: (k: OgrenciKarti) => void;
}) {
  const kp = kart.kademeli;
  const [gerekce, setGerekce] = useState("");
  const [secili, setSecili] = useState<string[]>(kp.tanidik.map((t) => t.id));
  const [mesaj, setMesaj] = useState<string | null>(null);
  const [bekliyor, setBekliyor] = useState(false);
  const [aileOnayi, setAileOnayi] = useState(false);
  const [ogrenciOnayi, setOgrenciOnayi] = useState(false);
  const [akranOnayi, setAkranOnayi] = useState(false);

  // Başka bir öğrenciye geçilince ya da sunucudan yeni grup gelince seçim güncellenir.
  const tanidikAnahtari = kp.tanidik.map((t) => t.id).join(",");
  useEffect(() => {
    setSecili(tanidikAnahtari ? tanidikAnahtari.split(",") : []);
    setAkranOnayi(false);
  }, [tanidikAnahtari, kart.id]);
  useEffect(() => {
    setAileOnayi(false);
    setOgrenciOnayi(false);
  }, [kart.id, kp.aktif]);

  const islem = async (fn: () => Promise<OgrenciKarti>, basari: string) => {
    setBekliyor(true);
    setMesaj(null);
    try {
      onGuncellendi(await fn());
      setGerekce("");
      setMesaj(basari);
    } catch (e) {
      setMesaj(e instanceof Error ? e.message : "Kaydedilemedi");
    } finally {
      setBekliyor(false);
    }
  };

  const degistir = (id: string) =>
    setSecili((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length < EN_FAZLA ? [...s, id] : s));
  const grupDegisti = secili.join(",") !== tanidikAnahtari;

  return (
    <div className="kart-bolumu kademeli-yonetimi">
      <h3>Kademeli köprü</h3>

      {!kp.aktif ? (
        <div className="kademeli-yonetimi__kapali">
          <p>
            Öğrenci olağan sınıf akışında. Sosyal etkileşimde destek gerekiyorsa, aile ve öğrencinin onayıyla kademeli
            programa alabilirsiniz. Öğrenci Aşama 0 (Keşif) ile başlar.
          </p>
          <fieldset className="onay-kutulari">
            <legend>Onaylar (ikisi de gerekli)</legend>
            <label>
              <input type="checkbox" checked={aileOnayi} onChange={(e) => setAileOnayi(e.target.checked)} />
              Ailenin onayı alındı
            </label>
            <label>
              <input type="checkbox" checked={ogrenciOnayi} onChange={(e) => setOgrenciOnayi(e.target.checked)} />
              Öğrencinin onayı alındı
            </label>
            <p className="kucuk-not">Yalnızca onayın alındığı ve tarihi kaydedilir; belge ya da gerekçe saklanmaz.</p>
          </fieldset>
          <button
            type="button"
            className="dugme dugme--kucuk"
            disabled={bekliyor || !aileOnayi || !ogrenciOnayi}
            onClick={() =>
              islem(
                () => api.programAyarla(kart.id, true, { aile_onayi: aileOnayi, ogrenci_onayi: ogrenciOnayi }),
                "Öğrenci kademeli programa alındı.",
              )
            }
          >
            Kademeli programa al
          </button>
        </div>
      ) : (
        <>
          <ol className="asama-cizelgesi" aria-label="Aşamalar">
            {kp.asamalar.map((a) => (
              <li key={a.no} className={`asama-cizelgesi__adim asama-cizelgesi__adim--${a.durum}`} aria-current={a.durum === "burada" ? "step" : undefined}>
                <span className="asama-cizelgesi__no">{a.durum === "gecildi" ? "✓" : a.no}</span>
                <span className="asama-cizelgesi__ad">{a.ad}</span>
              </li>
            ))}
          </ol>

          {kp.onay && (
            <p className="kucuk-not">Aile ve öğrenci onayı: {GUN.format(new Date(kp.onay.zaman))}.</p>
          )}

          {kp.gecis_kosullari.length > 0 && (
            <div className="kademeli-yonetimi__kosullar">
              <h4>Sonraki aşamaya geçiş koşulları (bu aşamada)</h4>
              <ul className="kosul-listesi">
                {kp.gecis_kosullari.map((k) => (
                  <li key={k.ad} className={k.tamam ? "kosul kosul--tamam" : "kosul"}>
                    <span className="kosul__isaret" aria-hidden="true">
                      {k.tamam ? "✓" : "•"}
                    </span>
                    <span className="kosul__ad">{k.ad}</span>
                    <span className="kosul__deger">{k.deger}</span>
                    <span className="gorunmez">{k.tamam ? "sağlandı" : "henüz sağlanmadı"}</span>
                  </li>
                ))}
              </ul>
              <p className="kucuk-not">
                Koşullar sağlanınca öneri gelir; geçişi siz onaylarsınız. Sayılar aşama değişince sıfırlanır.
              </p>
            </div>
          )}

          <div className="kademeli-yonetimi__kontroller">
            <label className="karar-karti__gerekce">
              Gerekçe (isteğe bağlı, geçmişe yazılır)
              <input
                type="text"
                value={gerekce}
                maxLength={140}
                placeholder="Örneğin: Son oturumlarda sık mola verdi"
                onChange={(e) => setGerekce(e.target.value)}
              />
            </label>
            <div className="dugme-sirasi">
              <button
                type="button"
                className="dugme dugme--kucuk"
                disabled={bekliyor || kp.asama === 0}
                onClick={() => islem(() => api.asamaAdim(kart.id, "geri", gerekce), "Önceki aşamaya dönüldü.")}
              >
                ← Önceki aşamaya dön
              </button>
              <button
                type="button"
                className="dugme dugme--kucuk"
                disabled={bekliyor || kp.asama === 3}
                onClick={() => islem(() => api.asamaAdim(kart.id, "ileri", gerekce), "Sonraki aşamaya geçildi.")}
              >
                Sonraki aşamaya geçir →
              </button>
              <button
                type="button"
                className="dugme dugme--kucuk dugme--sessiz"
                disabled={bekliyor}
                onClick={() => islem(() => api.programAyarla(kart.id, false, { gerekce }), "Öğrenci programdan çıktı.")}
              >
                Programdan çıkar
              </button>
            </div>
            <p className="kucuk-not">Önceki aşamaya dönmek her zaman serbesttir; öğrenciye ceza ya da uyarı gösterilmez.</p>
          </div>

          <fieldset className="tanidik-secimi">
            <legend>
              Tanıdık akran grubu ({secili.length}/{EN_FAZLA})
            </legend>
            <p className="kucuk-not">
              Aşama 1 ve 2'de öğrenci yalnızca bu arkadaşlarla eşleşir; grup dönüşümlü çalışır, böylece hep aynı
              arkadaş yorulmaz. Akran da gönüllüdür: grubu kaydetmeden önce onayını alın.
            </p>
            <div className="secim-dugmeleri">
              {kart.sinif_arkadaslari.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  className="secim"
                  aria-pressed={secili.includes(a.id)}
                  disabled={!secili.includes(a.id) && secili.length >= EN_FAZLA}
                  onClick={() => degistir(a.id)}
                >
                  {a.ad}
                </button>
              ))}
            </div>
            {grupDegisti && (
              <label className="onay-kutusu">
                <input type="checkbox" checked={akranOnayi} onChange={(e) => setAkranOnayi(e.target.checked)} />
                Seçtiğim arkadaşların onayını aldım
              </label>
            )}
            {kp.akran_onayi && !grupDegisti && (
              <p className="kucuk-not">Akran onayı: {GUN.format(new Date(kp.akran_onayi.zaman))}.</p>
            )}
            <button
              type="button"
              className="dugme dugme--ana dugme--kucuk"
              disabled={bekliyor || !grupDegisti || secili.length === 0 || !akranOnayi}
              onClick={() => islem(() => api.tanidikAyarla(kart.id, secili, akranOnayi), "Tanıdık akran grubu kaydedildi.")}
            >
              Grubu kaydet
            </button>
          </fieldset>

          {kart.es_ozeti.length > 0 && (
            <p className="kucuk-not">
              Dönüşüm:{" "}
              {kart.es_ozeti.map((e) => `${e.es_ad} ile ${e.oturum} oturum (${e.basarili} başarılı)`).join(", ")}.
            </p>
          )}
        </>
      )}

      {mesaj && (
        <p className="panel-uyarisi panel-uyarisi--olumlu" role="status">
          {mesaj}
        </p>
      )}

      {kp.gecmis.length > 0 && (
        <>
          <h4>Aşama geçmişi</h4>
          <ol className="kucuk-liste">
            {kp.gecmis.map((g, i) => (
              <li key={i}>
                {SAAT.format(new Date(g.zaman))}: {g.eski_ad ?? "Başlangıç"} → {g.yeni_ad} ({KAYNAK[g.kaynak] ?? g.kaynak})
                {g.gerekce && `. ${g.gerekce}`}
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
