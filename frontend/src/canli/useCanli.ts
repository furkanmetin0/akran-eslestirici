// Canlı bağlantı: WebSocket (/ws/canli), 10 sn ping, kopunca 1-2-4-8-15 sn aralıklarla yeniden bağlanma.
// WebSocket açılamazsa saniyede bir GET /api/live/me ile yoklamaya döner; hamleler REST'ten gider.
import { useCallback, useEffect, useRef, useState } from "react";
import { api, type HamleTuru } from "../api";
import { kimlikAl } from "../giris/kimlik";
import type { CanliMesaj, CanliOzet, Davet, Oturum, Varlik } from "../types";

export type BaglantiTuru = "baglaniyor" | "canli" | "yoklama";

export type CanliIstek =
  | { tip: "hazirim" }
  | { tip: "hazir_degilim" }
  | { tip: "davet_yanit"; davet_id: string; kabul: boolean }
  | { tip: "kod_olustur" }
  | { tip: "koda_katil"; kod: string }
  | { tip: "hamle"; oturum_id: string; tur: HamleTuru; deger?: string | number }
  | { tip: "mesaj"; oturum_id: string; tur: "kalip" | "emoji" | "yazi"; deger: string };

export interface CanliDurum {
  baglanti: BaglantiTuru;
  varlik: Varlik;
  metin: string | null;
  davet: Davet | null;
  kapanis: string | null;
  oturum: Oturum | null;
  arkadas: { id: string; ad: string; bagli: boolean } | null;
  mesajlar: CanliMesaj[];
  kaliplar: string[];
  yaziIzni: boolean;
  kod: string | null;
  hata: string | null;
}

const BOS: CanliDurum = {
  baglanti: "baglaniyor",
  varlik: "cevrimici",
  metin: null,
  davet: null,
  kapanis: null,
  oturum: null,
  arkadas: null,
  mesajlar: [],
  kaliplar: [],
  yaziIzni: false,
  kod: null,
  hata: null,
};

const ARALIKLAR = [1000, 2000, 4000, 8000, 15000];

function wsAdresi(token: string) {
  const protokol = window.location.protocol === "https:" ? "wss" : "ws";
  return `${protokol}://${window.location.host}/ws/canli?token=${encodeURIComponent(token)}`;
}

function ozettenDurum(o: CanliOzet): Partial<CanliDurum> {
  return {
    varlik: o.varlik,
    metin: o.metin,
    davet: o.davet,
    oturum: o.oturum,
    arkadas: o.arkadas,
    mesajlar: o.mesajlar,
    kaliplar: o.kaliplar,
    yaziIzni: o.yazi_izni,
    ...(o.kapanis ? { kapanis: o.kapanis } : {}),
  };
}

export function useCanli(ogrenciId: string, etkin = true) {
  const [d, setD] = useState<CanliDurum>(BOS);
  const wsRef = useRef<WebSocket | null>(null);
  const guncelle = useCallback((p: Partial<CanliDurum>) => setD((x) => ({ ...x, ...p })), []);

  useEffect(() => {
    if (!etkin) return;
    let kapandi = false;
    let deneme = 0;
    let ping: number | undefined;
    let yoklama: number | undefined;
    let yeniden: number | undefined;

    const yoklamaBaslat = () => {
      if (yoklama) return;
      guncelle({ baglanti: "yoklama" });
      const getir = () =>
        api
          .canliBen()
          .then((o) => guncelle(ozettenDurum(o)))
          .catch(() => {});
      getir();
      yoklama = window.setInterval(getir, 1000);
    };
    const yoklamaDurdur = () => {
      window.clearInterval(yoklama);
      yoklama = undefined;
    };

    const baglan = () => {
      const token = kimlikAl()?.token;
      if (!token || kapandi) return;
      const ws = new WebSocket(wsAdresi(token));
      wsRef.current = ws;
      ws.onopen = () => {
        deneme = 0;
        yoklamaDurdur();
        guncelle({ baglanti: "canli", hata: null });
        ping = window.setInterval(() => ws.readyState === 1 && ws.send(JSON.stringify({ tip: "ping" })), 10000);
      };
      ws.onmessage = (e) => {
        const m = JSON.parse(e.data);
        switch (m.tip) {
          case "durum":
            guncelle({ varlik: m.varlik, metin: m.metin });
            break;
          case "davet":
            guncelle({ davet: m.davet, kapanis: null });
            break;
          case "davet_kapandi":
            guncelle({ davet: null, kapanis: m.metin ?? null });
            break;
          case "kod":
            guncelle({ kod: m.kod });
            break;
          case "oturum":
            setD((x) => ({
              ...x,
              oturum: m.oturum,
              kaliplar: m.kaliplar ?? x.kaliplar,
              yaziIzni: m.yazi_izni ?? x.yaziIzni,
              // Yeni oturumun mesajları sıfırdan başlar.
              mesajlar: x.oturum?.id === m.oturum.id ? x.mesajlar : [],
              davet: null,
              kod: null,
            }));
            break;
          case "arkadas_baglanti":
            guncelle({ arkadas: m.arkadas });
            break;
          case "mesaj":
            setD((x) => ({ ...x, mesajlar: [...x.mesajlar.filter((y) => y.no !== m.mesaj.no), m.mesaj] }));
            break;
          case "hata":
            guncelle({ hata: m.metin });
            break;
        }
      };
      ws.onclose = () => {
        window.clearInterval(ping);
        if (wsRef.current === ws) wsRef.current = null;
        if (kapandi) return;
        // Açılamadı ya da koptu: yoklamaya dön, artan aralıklarla yeniden dene.
        yoklamaBaslat();
        yeniden = window.setTimeout(baglan, ARALIKLAR[Math.min(deneme++, ARALIKLAR.length - 1)]);
      };
    };

    baglan();
    return () => {
      kapandi = true;
      window.clearInterval(ping);
      window.clearTimeout(yeniden);
      yoklamaDurdur();
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [etkin, ogrenciId, guncelle]);

  const gonder = useCallback(
    async (m: CanliIstek) => {
      guncelle({ hata: null });
      const ws = wsRef.current;
      if (ws && ws.readyState === 1) {
        ws.send(JSON.stringify(m));
        return;
      }
      // Yoklama yedeği: aynı istekler REST uçlarından.
      try {
        let o: CanliOzet | null = null;
        if (m.tip === "hazirim" || m.tip === "hazir_degilim") o = await api.canliHazir(m.tip === "hazirim");
        else if (m.tip === "davet_yanit") o = await api.canliDavet(m.davet_id, m.kabul);
        else if (m.tip === "kod_olustur") guncelle({ kod: (await api.canliKod()).kod });
        else if (m.tip === "koda_katil") o = await api.canliKodaKatil(m.kod);
        else if (m.tip === "hamle") await api.hamle(m.oturum_id, ogrenciId, m.tur, m.deger);
        else if (m.tip === "mesaj") await api.canliMesaj(m.oturum_id, m.tur, m.deger);
        if (o) guncelle(ozettenDurum(o));
      } catch (e) {
        guncelle({ hata: e instanceof Error ? e.message : "Gönderilemedi" });
      }
    },
    [guncelle, ogrenciId],
  );

  const kapanisiUnut = useCallback(() => guncelle({ kapanis: null }), [guncelle]);
  const hatayiUnut = useCallback(() => guncelle({ hata: null }), [guncelle]);

  return { ...d, gonder, kapanisiUnut, hatayiUnut };
}
