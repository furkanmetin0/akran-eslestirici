// Arayüz ikonları: yalın, yuvarlak uçlu çizgiler. Hepsi currentColor kullanır.
import type { ReactNode } from "react";

function Ikon({ children, boyut = 22 }: { children: ReactNode; boyut?: number }) {
  return (
    <svg
      width={boyut}
      height={boyut}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export const EvIkon = () => (
  <Ikon>
    <path d="M3.5 11 12 4l8.5 7" />
    <path d="M6 9.5V20h4.5v-5.5h3V20H18V9.5" fill="currentColor" stroke="none" />
  </Ikon>
);

/** Hazırlık köşesi: köprü taşı biçiminde bir kemer. */
export const HazirlikIkon = () => (
  <Ikon>
    <path d="M4 20v-7a8 8 0 0 1 16 0v7h-5v-6a3 3 0 0 0-6 0v6Z" />
  </Ikon>
);

export const OyunIkon = () => (
  <Ikon>
    <path d="M7 7h10a4.5 4.5 0 0 1 4.3 5.8l-1.1 3.7a2.4 2.4 0 0 1-4 1L14 15.3h-4l-2.2 2.2a2.4 2.4 0 0 1-4-1l-1.1-3.7A4.5 4.5 0 0 1 7 7Z" fill="currentColor" stroke="none" />
    <path d="M8 10v3M6.5 11.5h3" stroke="#fff" strokeWidth="1.8" />
    <circle cx="16" cy="10.6" r="0.9" fill="#fff" stroke="none" />
    <circle cx="17.8" cy="12.4" r="0.9" fill="#fff" stroke="none" />
  </Ikon>
);

export const TakvimIkon = () => (
  <Ikon>
    <rect x="3.5" y="5" width="17" height="15" rx="3" />
    <path d="M8 3v4M16 3v4M3.5 10h17" />
    <path d="M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01" strokeWidth="2.8" />
  </Ikon>
);

export const ArkadasIkon = () => (
  <Ikon>
    <circle cx="9" cy="8" r="3.3" fill="currentColor" stroke="none" />
    <path d="M2.8 19.5c.6-3.6 3-5.5 6.2-5.5s5.6 1.9 6.2 5.5Z" fill="currentColor" stroke="none" />
    <circle cx="16.8" cy="8.8" r="2.6" fill="currentColor" stroke="none" opacity="0.75" />
    <path d="M16.6 13.4c2.6 0 4.3 1.6 4.8 4.6h-4.2" fill="currentColor" stroke="none" opacity="0.75" />
  </Ikon>
);

export const ProfilIkon = () => (
  <Ikon>
    <circle cx="12" cy="8" r="4" fill="currentColor" stroke="none" />
    <path d="M4 20.5c.8-4.2 3.8-6.5 8-6.5s7.2 2.3 8 6.5Z" fill="currentColor" stroke="none" />
  </Ikon>
);

export const SesIkon = ({ kapali = false }: { kapali?: boolean }) => (
  <Ikon boyut={18}>
    <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z" fill="currentColor" />
    {kapali ? (
      <path d="m16 9.5 5 5M21 9.5l-5 5" />
    ) : (
      <>
        <path d="M15.5 9.2a4 4 0 0 1 0 5.6" />
        <path d="M18.3 6.6a7.6 7.6 0 0 1 0 10.8" />
      </>
    )}
  </Ikon>
);

export const AyIkon = () => (
  <Ikon boyut={18}>
    <path d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1Z" fill="currentColor" />
  </Ikon>
);

export const GozIkon = () => (
  <Ikon boyut={18}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
    <circle cx="12" cy="12" r="2.8" fill="currentColor" />
  </Ikon>
);

export const MenuIkon = () => (
  <Ikon>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </Ikon>
);

export const KapatIkon = () => (
  <Ikon>
    <path d="m6 6 12 12M18 6 6 18" />
  </Ikon>
);

export const OkIkon = () => (
  <Ikon boyut={18}>
    <path d="M5 12h13M13 6.5 18.5 12 13 17.5" strokeWidth="2.6" />
  </Ikon>
);

export const AsagiIkon = () => (
  <Ikon boyut={16}>
    <path d="m6 9 6 6 6-6" strokeWidth="2.6" />
  </Ikon>
);

export const RoketIkon = () => (
  <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
    <path d="M19.5 5.5c4-1.6 7-1.1 7-1.1s.5 3-1.1 7l-7.6 7.6-5.9-5.9Z" fill="#232a6b" />
    <circle cx="20.6" cy="11.4" r="2.2" fill="#9fd0ff" />
    <path d="M12 13.1 8 12.5l-3.3 3.3 5.1 1.4ZM18.9 20l.6 4-3.3 3.3-1.4-5.1Z" fill="#3d7fe6" />
    <path d="M10.4 19.6c-1.8.4-3.4 2.7-3.9 6 3.3-.5 5.6-2.1 6-3.9Z" fill="#ff7a3d" />
  </svg>
);

export const OgretmenIkon = () => (
  <Ikon>
    <rect x="3" y="4" width="18" height="12" rx="2.5" />
    <path d="M7 12l3-3 2.5 2L17 7.5" />
    <path d="M9 20h6M12 16v4" />
  </Ikon>
);
