// Sayfanın arka planı: yumuşak dalgalar ve leke biçimleri. Tamamen özgün SVG, dış görsel kullanmaz.
// Sade görünümde yalnızca düz krem zemin kalır (süs ve şekil yok).

export function Background({ sade }: { sade: boolean }) {
  if (sade) return <div className="arka-plan arka-plan--sade" aria-hidden="true" />;
  return (
    <div className="arka-plan" aria-hidden="true">
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" role="presentation">
        <defs>
          <pattern id="cizgiler" width="22" height="26" patternUnits="userSpaceOnUse">
            <path d="M6 4 L7 12" stroke="#FFF4D6" strokeWidth="3" strokeLinecap="round" />
            <path d="M17 15 L18 23" stroke="#FFF4D6" strokeWidth="3" strokeLinecap="round" />
          </pattern>
        </defs>

        <rect width="1600" height="900" fill="#FFF7EA" />

        {/* Sol üst: hardal leke ve açık halesi */}
        <path
          d="M0 0 H560 C560 70 520 120 470 150 C420 180 400 250 330 300 C260 350 150 330 90 380 C50 410 20 430 0 440 Z"
          fill="#FCE3A6"
        />
        <path
          d="M0 0 H470 C470 60 440 110 395 135 C345 165 330 225 270 262 C205 300 110 285 50 330 C30 345 12 355 0 362 Z"
          fill="#F6C445"
        />
        <path
          d="M0 0 H470 C470 60 440 110 395 135 C345 165 330 225 270 262 C205 300 110 285 50 330 C30 345 12 355 0 362 Z"
          fill="url(#cizgiler)"
        />

        {/* Sağ üst: gök mavisi dalgalar */}
        <path
          d="M610 0 H1600 V330 C1500 300 1430 250 1330 240 C1210 228 1150 290 1030 280 C900 270 860 170 760 140 C690 120 650 70 610 0 Z"
          fill="#BFE6FA"
        />
        <path
          d="M700 0 H1600 V220 C1520 205 1460 160 1370 150 C1270 140 1200 190 1100 182 C990 172 950 110 860 85 C790 66 735 40 700 0 Z"
          fill="#4BB3EE"
        />

        {/* Alt sol: somon ve turuncu tepeler */}
        <path
          d="M0 640 C120 600 230 610 330 660 C420 705 520 700 620 690 C760 676 860 720 980 760 V900 H0 Z"
          fill="#FBC2AA"
        />
        <path
          d="M0 730 C140 690 260 700 360 740 C460 780 560 760 660 740 C800 712 900 770 1010 830 C1060 858 1100 880 1130 900 H0 Z"
          fill="#FF5A1F"
        />

        {/* Alt sağ: petrol yeşili leke ve açık halesi */}
        <path
          d="M1600 520 C1480 520 1380 560 1320 640 C1270 706 1250 800 1260 900 H1600 Z"
          fill="#A6DCD4"
        />
        <path
          d="M1600 600 C1510 600 1440 640 1400 700 C1365 752 1352 830 1356 900 H1600 Z"
          fill="#0B877D"
        />

        {/* Küçük süsler */}
        <path
          d="M1265 120 l14 -30 l14 30 l32 4 l-24 22 l7 32 l-29 -16 l-29 16 l7 -32 l-24 -22 Z"
          fill="#F6C445"
        />
        <path d="M1215 118 l-26 -8 M1222 140 l-28 4" stroke="#F6C445" strokeWidth="4" strokeLinecap="round" />
        <path d="M352 96 l7 22 l22 7 l-22 7 l-7 22 l-7 -22 l-22 -7 l22 -7 Z" fill="#4BB3EE" />
        <path d="M392 168 l5 15 l15 5 l-15 5 l-5 15 l-5 -15 l-15 -5 l15 -5 Z" fill="#4BB3EE" />
        <circle cx="635" cy="110" r="11" fill="none" stroke="#4BB3EE" strokeWidth="4" />
        <circle cx="678" cy="88" r="9" fill="#F6C445" />
        <path d="M720 150 C760 162 790 180 810 200" stroke="#4BB3EE" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M480 690 C520 690 555 705 580 730" stroke="#E0450F" strokeWidth="6" fill="none" strokeLinecap="round" />
        <path
          d="M110 800 C90 740 160 720 170 770 C180 820 230 800 220 760 C210 720 270 720 280 790"
          stroke="#0B877D"
          strokeWidth="6"
          fill="none"
          strokeLinecap="round"
        />
        <path d="M1475 690 l26 26 M1501 690 l-26 26" stroke="#F6C445" strokeWidth="7" strokeLinecap="round" />
        <path d="M1405 610 C1395 630 1392 650 1395 670" stroke="#0B877D" strokeWidth="5" fill="none" strokeLinecap="round" />
      </svg>
    </div>
  );
}
