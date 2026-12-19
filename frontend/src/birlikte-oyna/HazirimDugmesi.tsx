import { useState } from "react";
import { api } from "../api";

/**
 * Öğrencinin kendi "Hazırım" bildirimi. Aşama geçişi önerisinin üç şartından biridir;
 * öğretmen öneriyi ancak öğrenci hazır olduğunu söyledikten sonra görür.
 * İstenirse geri alınabilir; hiçbir zaman zorunlu değildir.
 */
export function HazirimDugmesi({
  ogrenciId,
  hazirim,
  sonrakiAsama,
  onDegisti,
}: {
  ogrenciId: string;
  hazirim: boolean;
  sonrakiAsama: string;
  onDegisti: () => void;
}) {
  const [bekliyor, setBekliyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);

  const degistir = async (deger: boolean) => {
    setBekliyor(true);
    setHata(null);
    try {
      await api.hazirimBildir(ogrenciId, deger);
      onDegisti();
    } catch (e) {
      setHata(e instanceof Error ? e.message : "Kaydedilemedi");
    } finally {
      setBekliyor(false);
    }
  };

  return (
    <div className={`hazirim${hazirim ? " hazirim--evet" : ""}`}>
      {hazirim ? (
        <>
          <p>
            <strong>Hazır olduğunu söyledin.</strong> Öğretmenin {sonrakiAsama} için karar verecek. Acele yok; burada
            kalmak da çok iyi.
          </p>
          <button type="button" className="dugme dugme--kucuk dugme--sessiz" disabled={bekliyor} onClick={() => degistir(false)}>
            Biraz daha burada kalmak istiyorum
          </button>
        </>
      ) : (
        <>
          <p>
            {sonrakiAsama} için hazır hissediyor musun? Söylersen öğretmenin görür. İstemezsen hiçbir şey yapman gerekmez.
          </p>
          <button type="button" className="dugme dugme--kucuk" disabled={bekliyor} onClick={() => degistir(true)}>
            Hazırım
          </button>
        </>
      )}
      {hata && <p className="panel-uyarisi">{hata}</p>}
    </div>
  );
}

const SONRAKI: Record<number, string> = {
  0: "ilk arkadaş oyununa geçmek",
  1: "arkadaşınla ders çalışmaya (uzman istasyonu) geçmek",
  2: "sınıfın olağan akışına katılmak",
};

export function sonrakiAsamaMetni(asama: number) {
  return SONRAKI[asama] ?? "bir sonraki aşamaya geçmek";
}
