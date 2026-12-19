/** Sayfa zemini: sıcak krem, üstte yumuşak şeftali bir şerit. Sade görünümde düz açık gri. */
export function Background({ sade }: { sade: boolean }) {
  return <div className={`arka-plan${sade ? " arka-plan--sade" : ""}`} aria-hidden="true" />;
}
