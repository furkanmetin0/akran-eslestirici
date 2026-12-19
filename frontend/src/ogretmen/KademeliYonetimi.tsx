import { useEffect, useState } from "react";
import { api } from "../api";
import type { OgrenciKarti } from "../types";

const SAAT = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const KAYNAK: Record<string, string> = { ogretmen: "Öğretmen", oneri: "Öneri onaylandı", geri_alma: "Geri alındı" };
const EN_FAZLA = 3;

/**
 * Kademeli köprü yönetimi (öğrenci kartının içinde):
 * aşama çizelgesi, önceki/sonraki aşama, programa alma/çıkarma, tanıdık akran grubu, aşama geçmişi.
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

  // Başka bir öğrenciye geçilince ya da sunucudan yeni grup gelince seçim güncellenir.
  const tanidikAnahtari = kp.tanidik.map((t) => t.id).join(",");
  useEffect(() => setSecili(tanidikAnahtari ? tanidikAnahtari.split(",") : []), [tanidikAnahtari, kart.id]);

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
          <button
            type="button"
            className="dugme dugme--kucuk"
            disabled={bekliyor}
            onClick={() => islem(() => api.programAyarla(kart.id, true), "Öğrenci kademeli programa alındı.")}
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
                onClick={() => islem(() => api.programAyarla(kart.id, false, gerekce), "Öğrenci programdan çıktı.")}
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
              arkadaş yorulmaz. Akranın da onayını alın.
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
            <button
              type="button"
              className="dugme dugme--ana dugme--kucuk"
              disabled={bekliyor || !grupDegisti || secili.length === 0}
              onClick={() => islem(() => api.tanidikAyarla(kart.id, secili), "Tanıdık akran grubu kaydedildi.")}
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
