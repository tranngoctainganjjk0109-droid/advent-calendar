const art = {
  first: <>
    <path fill="#ff94ad" d="M26 21C9 21 11 5 19 8Q25 10 26 21ZM26 21Q27 8 34 8C43 9 39 22 26 21Z"/>
    <rect x="10" y="23" width="32" height="21" rx="3" fill="#ffb6c6"/>
    <rect x="7" y="18" width="38" height="9" rx="2" fill="#ffe6ab"/>
    <path fill="#ffdb77" d="M22 18h8v26h-8z"/>
    <path stroke="#fff" d="M13 31v6"/>
  </>,
  week: <>
    <rect x="8" y="10" width="36" height="34" rx="5" fill="#a5e2d4"/>
    <rect x="8" y="10" width="36" height="31" rx="5" fill="#fff9e5"/>
    <path fill="#86d9c9" d="M8 20v-5q0-5 5-5h26q5 0 5 5v5Z"/>
    <path d="M17 6v8m18-8v8" strokeWidth="4"/>
    <path fill="#ffcf63" d="m26 22 3 5 6 1-4.5 4 .8 6-5.3-3-5.3 3 .8-6-4.5-4 6-1Z"/>
  </>,
  christmas: <>
    <rect x="22" y="36" width="8" height="10" rx="1" fill="#db9571"/>
    <path fill="#8bd2b4" d="M26 9 12 25h6L7 39h38L34 25h6Z"/>
    <path fill="#ffda69" d="m26 3 2.5 5 5.5 1-4 4 .6 5-4.6-2.6-4.6 2.6.6-5-4-4 5.5-1Z"/>
    <path d="M16 28q10 6 20 0" stroke="#fff5cb" strokeWidth="3"/>
    <g fill="#ff91a6" strokeWidth="1.3"><circle cx="25" cy="23" r="2.5"/><circle cx="18" cy="34" r="2.5"/><circle cx="34" cy="32" r="2.5"/></g>
  </>,
  newyear: <>
    <path d="M8 8l4 5m15-9v5m15 2-4 4M5 26h5m32 2h5" stroke="#dc7798" strokeWidth="3"/>
    <path fill="#ffda73" d="M27 12q2 10 11 11-10 2-11 12-2-10-12-12 10-2 12-11Z"/>
    <path fill="#ff9db4" d="M6 45q17-2 20-11 8 9 19 11Z"/>
    <path d="m12 39 5-6m17 3 4 3" stroke="#74bdba" strokeWidth="3"/>
  </>,
  halfway: <>
    <path fill="#f9c876" d="M5 28Q5 7 26 7t21 21Z"/>
    <path fill="#fff8d9" d="M5 28h42q-2 11-10 5H15Q7 39 5 28Z"/>
    <path fill="#91d8ca" d="M17 28Q18 12 26 7q8 5 9 21Z"/>
    <path d="m13 34 8 7m18-7-8 7"/>
    <path fill="#f69e9c" d="M19 39h14l-2 8H21Z"/>
  </>,
  speed: <>
    <path fill="#ffcf73" d="M17 30Q6 31 5 47q16-1 17-12Z"/>
    <path fill="#f89ab3" d="M15 21 6 23l-3 8 13-1 6 6-1 13 8-3 2-10Z"/>
    <path fill="#ffeacf" d="M13 27Q24 5 47 5q0 22-22 34Z"/>
    <circle cx="33" cy="19" r="5" fill="#88dbd1"/>
  </>,
  spring: <>
    <path fill="#8fd9b4" d="M25 35Q12 31 5 45q16 4 20-10Zm3 1q13-6 19 5-11 7-19-5Z"/>
    <g fill="#ffadbf">{[0,72,144,216,288].map(angle =>
      <ellipse key={angle} cx="26" cy="13" rx="8" ry="10" transform={`rotate(${angle} 26 24)`} />
    )}</g>
    <circle cx="26" cy="24" r="7" fill="#ffda73"/>
  </>,
  clock: <>
    <path fill="#ffacbb" d="M5 19Q1 3 18 6ZM47 19Q51 3 34 6Z"/>
    <path d="m14 40-4 6m28-6 4 6"/>
    <circle cx="26" cy="27" r="18" fill="#9edfd2"/>
    <circle cx="26" cy="27" r="14" fill="#fff5dc"/>
    <path d="M26 17v10l7 4" strokeWidth="3"/>
  </>,
  finish: <>
    <path fill="#ffa7b5" d="M8 6h13l13 24-10 5Zm36 0H31L18 30l10 5Z"/>
    <circle cx="26" cy="33" r="15" fill="#ffda78"/>
    <path fill="#fff4d6" d="m26 22 3 7 8 1-6 5 2 7-7-4-7 4 2-7-6-5 8-1Z"/>
  </>,
  final: <>
    <path fill="#9ddcca" d="M4 44q9-14 21-7 12-7 23 7Z"/>
    <path d="M15 40V7" strokeWidth="3"/>
    <path fill="#ff9aaa" d="M16 10c11-8 18 7 30 0l-6 10 6 8c-13 6-19-8-30 0Z"/>
    <path fill="#fff4c8" stroke="none" d="M22 15q6-2 13 2v6q-7-4-13-2Z"/>
    <circle cx="15" cy="7" r="3.5" fill="#ffda78"/>
  </>,
};

export default function StampArt({ id }) {
  return <svg className="stamp-art" viewBox="0 0 52 52" aria-hidden="true"
    fill="none" stroke="#633c51" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {art[id]}
  </svg>;
}
