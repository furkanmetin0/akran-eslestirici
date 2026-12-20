// Yumuşak geri bildirim sesleri (Web Audio). Üst menüdeki "Sesi kapat" ile tamamen susar.
let acik = true;
let baglam: AudioContext | null = null;

export function sesAyarla(deger: boolean) {
  acik = deger;
}

function cal(notalar: number[], sure = 0.14) {
  if (!acik) return;
  try {
    baglam ??= new AudioContext();
    const t0 = baglam.currentTime;
    notalar.forEach((frekans, i) => {
      const osc = baglam!.createOscillator();
      const kazanc = baglam!.createGain();
      osc.type = "sine";
      osc.frequency.value = frekans;
      const t = t0 + i * sure;
      kazanc.gain.setValueAtTime(0, t);
      kazanc.gain.linearRampToValueAtTime(0.08, t + 0.02);
      kazanc.gain.exponentialRampToValueAtTime(0.001, t + sure * 1.8);
      osc.connect(kazanc).connect(baglam!.destination);
      osc.start(t);
      osc.stop(t + sure * 2);
    });
  } catch {
    /* tarayıcı sese izin vermiyor; sessiz devam */
  }
}

/** Köprü taşı eklendi ya da oyun tamamlandı. */
export const basariSesi = () => cal([523, 659, 784]);
/** Sıra sana geçti. */
export const siraSesi = () => cal([660], 0.12);

/** Girişte tek, kısa onay sesi. */
export const onaySesi = () => cal([587, 784], 0.1);
