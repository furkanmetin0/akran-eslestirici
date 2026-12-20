import { useEffect, useState } from "react";
import { api, type SinifListesiOgesi } from "../api";
import { MESAJLAR } from "./metinler";

/** 9 resimlik havuz (bir kez yüklenir). */
export function useResimHavuzu() {
  const [havuz, setHavuz] = useState<string[]>([]);
  useEffect(() => {
    api.resimHavuzu().then(setHavuz).catch(() => setHavuz([]));
  }, []);
  return havuz;
}

/** Sınıf kodunu denetler ve öğrenci listesini getirir. */
export async function sinifiBul(kod: string): Promise<{ liste: SinifListesiOgesi[] } | { hata: string }> {
  try {
    return { liste: await api.sinifListesi(kod) };
  } catch (e) {
    if (e instanceof Error && "durum" in e && (e as { durum: number }).durum === 404) return { hata: MESAJLAR.kodYok };
    return { hata: MESAJLAR.sunucuYok };
  }
}
