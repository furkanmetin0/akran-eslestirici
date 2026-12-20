// Tasarımdaki çizgi simgeler (24x24, yuvarlak uçlu).
const YOLLAR = {
  oyun: <><rect x="3" y="7" width="18" height="11" rx="5" /><path d="M8 11v3M6.5 12.5h3M15.5 12h.01M18 13.5h.01" /></>,
  yildiz: <path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.3L12 16l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z" />,
  kep: <><path d="M3 9l9-5 9 5-9 5z" /><path d="M7 11.5V16c0 1.5 2.5 3 5 3s5-1.5 5-3v-4.5" /></>,
  ev: <><path d="M4 11l8-6.5 8 6.5" /><path d="M6.5 9.5V19h11V9.5" /></>,
  goz: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></>,
  ok: <path d="M5 12h14M13 6l6 6-6 6" />,
  geri: <path d="M19 12H5M11 6l-6 6 6 6" />,
  oynat: <path d="M8 5.5v13l10.5-6.5z" />,
  tik: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  mola: <path d="M9 5v14M15 5v14" />,
  ses: <><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" /><path d="M15.5 9.5a3.5 3.5 0 010 5M18 7a7 7 0 010 10" /></>,
  zil: <><path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15z" /><path d="M10 20.5h4" /></>,
  grafik: <path d="M4 19.5h16M7 16v-5M12 16V7M17 16v-8" />,
  kalp: <path d="M12 19.5S4 15 4 9.5A4 4 0 0112 7a4 4 0 018 2.5C20 15 12 19.5 12 19.5z" />,
  kisiler: <><circle cx="9" cy="9" r="3" /><circle cx="16.5" cy="10" r="2.5" /><path d="M3.5 19c.8-3 3-4.5 5.5-4.5s4.7 1.5 5.5 4.5M14.5 15c2.4-.3 4.6.9 5.5 4" /></>,
  saat: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  bayrak: <><path d="M5 20V4.5" /><path d="M5 5h11l-2 3.5 2 3.5H5" /></>,
  liste: <><path d="M8 7h11M8 12h11M8 17h11" /><path d="M4.5 7h.01M4.5 12h.01M4.5 17h.01" /></>,
  balon: <path d="M4.5 6.5A2.5 2.5 0 017 4h10a2.5 2.5 0 012.5 2.5v7A2.5 2.5 0 0117 16h-6l-4.5 3.5V16H7a2.5 2.5 0 01-2.5-2.5z" />,
  isik: <><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z" /></>,
  kopru: <><path d="M3 17c3-7 15-7 18 0" /><path d="M3 17h18M7 13.5V17M12 12v5M17 13.5V17" /></>,
  yenile: <><path d="M4.5 12a7.5 7.5 0 0113-5.1L19.5 9" /><path d="M19.5 4.5V9H15" /><path d="M19.5 12a7.5 7.5 0 01-13 5.1L4.5 15" /><path d="M4.5 19.5V15H9" /></>,
  kilit: <><rect x="5" y="10.5" width="14" height="9.5" rx="2.5" /><path d="M8 10.5V8a4 4 0 018 0v2.5" /></>,
  arti: <path d="M12 5v14M5 12h14" />,
  kalem: <path d="M15 5l4 4L8.5 19.5H4.5v-4z" />,
}

export default function Ikon({ ad, boyut = 20, renk = 'currentColor', kalinlik = 2.2, ...rest }) {
  return (
    <svg width={boyut} height={boyut} viewBox="0 0 24 24" fill="none" stroke={renk} strokeWidth={kalinlik}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      {YOLLAR[ad]}
    </svg>
  )
}
