import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api";
import { basariSesi, siraSesi } from "../ses";
import type { ProvaHamleTuru, ProvaOturumu, ProvaYaniti } from "../types";
import { hareketsizMi, ProvaArkadasiRozeti } from "./ProvaArkadasiRozeti";

/**
 * İstasyon 2: Isınma provası. "Yarım harita" prova arkadaşıyla oynanır; görsel dil
 * Birlikte Oyna'daki ısınma oyunuyla aynıdır. Prova arkadaşı kurallı bir programdır.
 * Yanlış seçim yalnızca bir ipucunu vurgular; sayaç ya da puan yoktur.
 */
export function ProvaIsinmasi({ ogrenciId, onDegisti }: { ogrenciId: string; onDegisti: () => void }) {
  const [oturum, setOturum] = useState<ProvaOturumu | null>(null);
  const [gizli, setGizli] = useState(0); // "yazıyor…" sürerken gösterilmeyen son mesaj sayısı
  const [mesaj, setMesaj] = useState<string | null>(null);
  const [vurgu, setVurgu] = useState<string | null>(null);
  const [denenen, setDenenen] = useState<number[]>([]);
  const [hata, setHata] = useState<string | null>(null);
  const [bekliyor, setBekliyor] = useState(false);
  const zamanlayici = useRef<number | null>(null);

  const ac = useCallback(async () => {
    setHata(null);
    setMesaj(null);
    setVurgu(null);
    setDenenen([]);
    setGizli(0);
    try {
      setOturum(await api.provaAc(ogrenciId));
    } catch (e) {
      setHata(e instanceof Error ? e.message : "Prova açılamadı");
    }
  }, [ogrenciId]);

  // Ekran açılınca tek bir prova açılır (StrictMode efekti iki kez çalıştırsa da).
  const acildi = useRef(false);
  useEffect(() => {
    if (!acildi.current) {
      acildi.current = true;
      ac();
    }
  }, [ac]);
  useEffect(
    () => () => {
      if (zamanlayici.current) window.clearTimeout(zamanlayici.current);
    },
    [],
  );

  const hamle = async (tur: ProvaHamleTuru, deger?: string | number) => {
    if (!oturum) return;
    setBekliyor(true);
    setHata(null);
    try {
      const y: ProvaYaniti = await api.provaHamle(oturum.id, tur, deger);
      setOturum(y.oturum);
      setMesaj(y.mesaj);
      setVurgu(y.vurgu);
      if (tur === "cevap" && !y.oturum.bitti && typeof deger === "number") setDenenen((d) => [...d, deger]);
      if (y.oturum.basarili) {
        basariSesi();
        onDegisti();
      }
      const bekle = hareketsizMi() ? 0 : y.bekle_ms;
      if (y.prova_hamlesi && bekle > 0) {
        setGizli(1);
        zamanlayici.current = window.setTimeout(() => {
          setGizli(0);
          if (y.oturum.sira === "ogrenci" && !y.oturum.mola) siraSesi();
        }, bekle);
      } else {
        setGizli(0);
      }
    } catch (e) {
      setHata(e instanceof Error ? e.message : "Hamle yapılamadı");
    } finally {
      setBekliyor(false);
    }
  };

  if (hata && !oturum) return <p className="panel-uyarisi">{hata}</p>;
  if (!oturum) return <p className="adim-karti">Prova hazırlanıyor</p>;

  const yaziyor = gizli > 0;
  const siraBende = oturum.sira === "ogrenci" && !yaziyor;
  const gorunen = oturum.paylasilan.slice(0, oturum.paylasilan.length - gizli);
  const paylastiklarim = new Set(oturum.paylasilan.filter((p) => p.kim === "ogrenci").map((p) => p.ipucu));
  const pasif = !siraBende || bekliyor || oturum.mola;

  if (oturum.bitti) {
    return (
      <section className="adim-karti adim-karti--basari" aria-live="polite">
        <h3>{oturum.basarili ? "Birlikte buldunuz" : "Bugünlük bu kadar"}</h3>
        {mesaj && <p>{mesaj}</p>}
        <div className="dugme-sirasi">
          <button type="button" className="dugme dugme--ana dugme--kucuk" onClick={ac}>
            Bir daha prova et
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="adim-karti oyun prova" aria-labelledby="prova-baslik">
      <div className="prova__ust">
        <h3 id="prova-baslik">{oturum.oyun.ad}</h3>
        {!oturum.mola && (
          <button type="button" className="dugme dugme--mola" onClick={() => hamle("mola")}>
            Mola ver
          </button>
        )}
      </div>
      <p className="oyun__hedef">{oturum.oyun.hedef}</p>
      <p>
        Bu provada oyun arkadaşın: <ProvaArkadasiRozeti />
      </p>

      {oturum.mola ? (
        <div className="mola-karti" aria-live="polite">
          <h4>Mola</h4>
          <p>İstediğin kadar dinlen. Prova arkadaşı bekliyor. Hazır olduğunda "Devam et" düğmesine bas.</p>
          <div className="dugme-sirasi">
            <button type="button" className="dugme dugme--ana" onClick={() => hamle("devam")}>
              Devam et
            </button>
            <button type="button" className="dugme dugme--sessiz" onClick={() => hamle("ayril")}>
              Bugünlük bitir
            </button>
          </div>
        </div>
      ) : (
        <p className={`sira-gostergesi${siraBende ? " sira-gostergesi--bende" : ""}`} aria-live="polite">
          {siraBende ? "Sıra sende" : "Sıra prova arkadaşında. Onun ipucunu bekle."}
        </p>
      )}

      <div className="oyun__ipuclari">
        <h4>Senin ipuçların</h4>
        <ul>
          {oturum.benim_ipuclarim.map((ip) => {
            const paylasildi = paylastiklarim.has(ip.id);
            return (
              <li key={ip.id} className={`ipucu${paylasildi ? " ipucu--paylasildi" : ""}${vurgu === ip.id ? " vurgu" : ""}`}>
                <span>
                  {vurgu === ip.id && <strong className="vurgu__etiket">Bu ipucuna bak: </strong>}
                  {ip.metin}
                </span>
                <button
                  type="button"
                  className="dugme dugme--kucuk"
                  disabled={pasif || paylasildi}
                  onClick={() => hamle("ipucu_paylas", ip.id)}
                >
                  {paylasildi ? "Paylaşıldı" : "Paylaş"}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="sohbet" aria-label="Paylaşılanlar" aria-live="polite">
        {gorunen.length === 0 && <p className="sohbet__bos">Paylaşılan ipuçları burada görünecek.</p>}
        {gorunen.map((p, i) => (
          <p
            key={i}
            className={`balon${p.kim === "ogrenci" ? " balon--ben" : " balon--prova"}${p.ipucu && vurgu === p.ipucu ? " vurgu" : ""}`}
          >
            <span className="balon__kim">{p.kim === "ogrenci" ? "Sen" : "Prova arkadaşı (bilgisayar)"}</span>
            {p.ipucu && vurgu === p.ipucu && <strong className="vurgu__etiket">Bu ipucuna bak: </strong>}
            {p.metin}
          </p>
        ))}
        {yaziyor && (
          <p className="balon balon--prova yaziyor" role="status">
            <span className="balon__kim">Prova arkadaşı (bilgisayar)</span>
            yazıyor…
          </p>
        )}
      </div>

      <div className="hazir-cumleler" aria-label="Hazır cümleler">
        {oturum.hazir_cumleler.map((c) => (
          <button key={c} type="button" className="secim" disabled={pasif} onClick={() => hamle("hazir_cumle", c)}>
            {c}
          </button>
        ))}
      </div>
      <div className="emoji-dugmeleri" role="group" aria-label="Emoji ile cevap ver">
        {oturum.emoji_cumleleri.map((c) => {
          const [emoji, ...anlam] = c.split(" ");
          return (
            <button key={c} type="button" className="emoji-dugmesi" disabled={pasif} onClick={() => hamle("hazir_cumle", c)}>
              <span aria-hidden="true">{emoji}</span>
              <span className="emoji-dugmesi__anlam">{anlam.join(" ")}</span>
            </button>
          );
        })}
      </div>

      <fieldset className="istasyonlar">
        <legend>Hangi yer? İpuçlarını birleştirip sen seç.</legend>
        <div className="istasyonlar__izgara">
          {oturum.oyun.secenekler.map((s, i) => (
            <button
              key={s}
              type="button"
              className={`istasyon${denenen.includes(i) ? " istasyon--degil" : ""}`}
              disabled={bekliyor || oturum.mola || yaziyor}
              onClick={() => hamle("cevap", i)}
            >
              {s}
            </button>
          ))}
        </div>
        {mesaj && (
          <p className="nazik-not" role="status">
            {mesaj}
          </p>
        )}
      </fieldset>

      {hata && (
        <p className="panel-uyarisi" role="status">
          {hata}
        </p>
      )}
    </section>
  );
}
