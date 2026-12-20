import { useCallback, useEffect, useRef, useState } from "react";

/** Bir isteği belirli aralıklarla tekrarlar (plan: saniyede bir yoklama). */
export function usePolling<T>(
  getir: (() => Promise<T>) | null,
  aralikMs = 1000,
  anahtar: string | number = "",
) {
  const [veri, setVeri] = useState<T | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const getirRef = useRef(getir);
  getirRef.current = getir;

  const yenile = useCallback(async () => {
    if (!getirRef.current) return;
    try {
      setVeri(await getirRef.current());
      setHata(null);
    } catch (e) {
      setHata(e instanceof Error ? e.message : "Bağlantı hatası");
    }
  }, []);

  const etkin = getir !== null;
  useEffect(() => {
    if (!etkin) {
      setVeri(null);
      return;
    }
    yenile();
    const zamanlayici = window.setInterval(yenile, aralikMs);
    return () => window.clearInterval(zamanlayici);
  }, [etkin, aralikMs, yenile, anahtar]);

  return { veri, hata, yenile, setVeri };
}
