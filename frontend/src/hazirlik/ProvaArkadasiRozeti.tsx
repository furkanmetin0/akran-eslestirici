/**
 * Prova arkadaşının sabit görünümü. Bir bilgisayar programıdır: insan adı, insan yüzü ya da
 * robot yüzü yoktur. Simgesi köprü taşı biçiminde geometrik bir şekildir.
 */
export function ProvaTasi({ boyut = 28 }: { boyut?: number }) {
  return (
    <svg width={boyut} height={boyut} viewBox="0 0 32 32" aria-hidden="true" focusable="false" className="prova-tasi">
      <path d="M4 27V15a12 12 0 0 1 24 0v12h-7v-9a5 5 0 0 0-10 0v9Z" fill="var(--gok)" />
      <path d="M8.5 9.5 12 13M23.5 9.5 20 13M16 4.5V9" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Prova arkadaşının adı ve "bilgisayar programı" açıklaması, tek satırda. */
export function ProvaArkadasiRozeti() {
  return (
    <span className="prova-rozeti">
      <ProvaTasi boyut={22} />
      <span>
        Prova arkadaşı <span className="prova-rozeti__alt">(bilgisayar programı)</span>
      </span>
    </span>
  );
}

/** Her ekranda görünen açıklama: prova arkadaşı gerçek bir arkadaş değildir. */
export function ProvaAciklamasi({ metin }: { metin: string }) {
  return (
    <p className="prova-aciklamasi">
      <ProvaTasi boyut={30} />
      <span>{metin}</span>
    </p>
  );
}

/** Hareketi azalt açıksa (uygulama ya da işletim sistemi) beklemeler sıfırlanır. */
export function hareketsizMi() {
  return (
    document.documentElement.classList.contains("hareketsiz") ||
    (typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  );
}
