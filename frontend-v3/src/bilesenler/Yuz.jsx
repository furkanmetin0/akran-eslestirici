// Duygu check-in yüzleri: sade çizim, abartısız ifadeler.
const AGIZ = {
  iyi: 'M17 30q7 6 14 0',
  mutlu: 'M17 30q7 6 14 0',
  sakin: 'M18 31h12',
  yorgun: 'M18 32q6 -3 12 0',
  endiseli: 'M17 32q3.5 -3 7 0t7 0',
  dusunceli: 'M19 31l10 -2',
}
const GOZ = {
  yorgun: <><path d="M15 21h5M28 21h5" /></>,
}
const ZEMIN = { iyi: '#C8EBD9', mutlu: '#C8EBD9', sakin: '#D5E8F7', yorgun: '#DCD3F5', endiseli: '#FFF1B8', dusunceli: '#FFE0CF', bilmiyorum: '#EFE9DF' }

export default function Yuz({ tur, boyut = 52 }) {
  if (tur === 'bilmiyorum') {
    return <span className="yuz" style={{ background: ZEMIN.bilmiyorum, width: boyut, height: boyut }}>?</span>
  }
  return (
    <svg width={boyut} height={boyut} viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="24" fill={ZEMIN[tur]} />
      <g stroke="#2B3A55" strokeWidth="2.6" strokeLinecap="round" fill="none">
        {GOZ[tur] || <><circle cx="17.5" cy="21" r="1.6" fill="#2B3A55" /><circle cx="30.5" cy="21" r="1.6" fill="#2B3A55" /></>}
        <path d={AGIZ[tur]} />
      </g>
    </svg>
  )
}
