import { useState } from "react";
import { api } from "../api";
import type { Sinif } from "../types";

/**
 * Öğretmenin canlı oyun araçları: oyun kodu, bir ikiliye davet ve serbest yazı izni.
 * Serbest yazı varsayılan olarak kapalıdır; açılırsa en çok 80 harf ve oturum bitince silinir.
 */
export function CanliOyunAraclari({ sinif }: { sinif: Sinif }) {
  const [kod, setKod] = useState<string | null>(null);
  const [a, setA] = useState("P7");
  const [b, setB] = useState("P1");
  const [izinli, setIzinli] = useState<Record<string, boolean>>({});
  const [not, setNot] = useState<string | null>(null);
  const anahtar = [a, b].sort().join("-");

  const islem = async (fn: () => Promise<string>) => {
    setNot(null);
    try {
      setNot(await fn());
    } catch (e) {
      setNot(e instanceof Error ? e.message : "İşlem yapılamadı");
    }
  };

  const secici = (deger: string, setDeger: (x: string) => void, etiket: string) => (
    <label className="canli-arac__secici">
      <span>{etiket}</span>
      <select value={deger} onChange={(e) => setDeger(e.target.value)}>
        {sinif.ogrenciler.map((o) => (
          <option key={o.id} value={o.id}>
            {o.ad}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <section className="canli-araclar yuzey" aria-labelledby="canli-arac-baslik">
      <h2 id="canli-arac-baslik">Canlı oyun</h2>
      <div className="canli-araclar__satir">
        <button
          type="button"
          className="dugme"
          onClick={() =>
            islem(async () => {
              const r = await api.canliKod();
              setKod(r.kod);
              return "Kodu tahtaya yazın; iki öğrenci girince davet gider.";
            })
          }
        >
          Oyun kodu oluştur
        </button>
        {kod && <strong className="oyun-kodu">{kod}</strong>}
      </div>
      <div className="canli-araclar__satir">
        {secici(a, setA, "Öğrenci")}
        {secici(b, setB, "Arkadaşı")}
        <button
          type="button"
          className="dugme"
          disabled={a === b}
          onClick={() =>
            islem(async () => {
              const r = await api.canliEsle(a, b);
              return `Davet gönderildi: ${r.oyun}.`;
            })
          }
        >
          İkiliye davet gönder
        </button>
        <label className="canli-arac__anahtar">
          <input
            type="checkbox"
            checked={!!izinli[anahtar]}
            disabled={a === b}
            onChange={(e) => {
              const izin = e.target.checked;
              islem(async () => {
                await api.serbestYazi(a, b, izin);
                setIzinli((x) => ({ ...x, [anahtar]: izin }));
                return izin ? "Bu ikili kısa yazı gönderebilir." : "Bu ikili hazır cümle ve emoji kullanır.";
              });
            }}
          />
          Serbest yazıya izin ver
        </label>
      </div>
      {not && (
        <p className="kucuk-not" role="status">
          {not}
        </p>
      )}
    </section>
  );
}
