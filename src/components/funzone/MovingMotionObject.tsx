import type { ReactNode } from 'react';

/** Each side profile faces right in the same centered 45 × 45 drawing area. */
const artwork: Record<string, ReactNode> = {
  car: <>
    <path d="M-21 5V-2H-14L-7-12H7L15-2L21 2V11H-21Z" fill="#e76955" />
    <path d="M-10-3L-5-9H5L11-3Z" fill="#d9f2ff" />
    <path d="M1-10V-3" stroke="#9c3e35" />
    <rect x="16" y="2" width="5" height="4" rx="1" fill="#ffe8a2" />
    <circle cx="-12" cy="12" r="5" fill="#34485c" /><circle cx="12" cy="12" r="5" fill="#34485c" />
    <circle cx="-12" cy="12" r="2" fill="#d8e0e9" /><circle cx="12" cy="12" r="2" fill="#d8e0e9" />
  </>,
  bicycle: <>
    <circle cx="-14" cy="12" r="7" fill="#edf7fe" /><circle cx="14" cy="12" r="7" fill="#edf7fe" />
    <path d="M-14 12L-6-1L3 12H-14M-6-1H9L14 12M3 12L9-1L8-6H13" fill="none" stroke="#328b94" strokeWidth="2.5" />
    <path d="M-10-3H-3" stroke="#425d73" strokeWidth="2.5" />
    <circle cx="0" cy="-17" r="4" fill="#f1ba83" />
    <path d="M-4-18Q0-23 5-18" fill="#e27653" />
    <path d="M-2-12L-6-5L1 1L-2 8M-2-11L4-5L10-5" fill="none" stroke="#5a679e" strokeWidth="3" />
    <circle cx="2" cy="-17" r=".6" fill="#233e50" stroke="none" />
  </>,
  rocket: <>
    <path d="M-13-6L-22 0L-13 6" fill="#ffb943" stroke="#d9852d" />
    <path d="M-12-7L-17-16L-4-10M-12 7L-17 16L-4 10" fill="#d85b60" />
    <path d="M-13-8Q5-13 21 0Q5 13-13 8Z" fill="#f0f5fc" />
    <path d="M12-6Q17-4 21 0Q17 4 12 6Z" fill="#dc6762" />
    <circle cx="3" cy="0" r="4" fill="#84cae5" />
    <path d="M-13-8V8" stroke="#788ea8" />
  </>,
  skateboard: <>
    <path d="M-21 2Q-18 7-13 7H12Q19 7 22-1" fill="none" stroke="#8052a7" strokeWidth="5" />
    <path d="M-9 12V8M10 12V8" stroke="#537185" strokeWidth="2.5" />
    <circle cx="-10" cy="14" r="4" fill="#edaa43" /><circle cx="11" cy="14" r="4" fill="#edaa43" />
    <path d="M-8-5H10M5-10L11-5L5 0" fill="none" stroke="#285e80" strokeWidth="2.5" />
  </>,
  train: <>
    <path d="M-21 10V-9H-7V-3H14V-14H19V3L22 11Z" fill="#348a9d" />
    <path d="M-22-10H-6M12-15H21" stroke="#2e526a" strokeWidth="3" />
    <rect x="-17" y="-6" width="6" height="7" fill="#cef1f6" />
    <path d="M-7 8H17" stroke="#e5c16c" strokeWidth="3" />
    <circle cx="-14" cy="13" r="5" fill="#485570" /><circle cx="0" cy="13" r="5" fill="#485570" /><circle cx="13" cy="13" r="5" fill="#485570" />
    <path d="M-14 13H13" stroke="#d6e2e8" strokeWidth="2" /><circle cx="20" cy="2" r="2" fill="#ffe5a1" />
  </>,
  airplane: <>
    <path d="M-19-3L-22-13L-16-12L-8-3H14Q19-3 22 1Q19 5 14 5H-18L-22 1Z" fill="#e9f2fb" />
    <path d="M-3-2L-10-19L-3-18L9-2M-3 4L-10 19L-3 18L9 4" fill="#769cc7" />
    <path d="M12-2L17 0H11Z" fill="#466981" />
    <path d="M-14 1H7" stroke="#db7b56" strokeWidth="2" />
  </>,
  boat: <>
    <path d="M-21 4H22L12 15H-13Z" fill="#528fbd" />
    <path d="M-13 3V-8H4L13 3Z" fill="#f6f4e8" />
    <path d="M-8-5H2L7 0H-8Z" fill="#94d2e5" />
    <path d="M-20 5H19" stroke="#e9ad56" strokeWidth="3" />
    <path d="M-20 19Q-15 16-10 19Q-5 22 0 19Q5 16 10 19Q15 22 20 19" fill="none" stroke="#5aa6c4" strokeWidth="2" />
  </>,
  robot: <>
    <path d="M-5-15V-20" stroke="#7d6597" strokeWidth="2" /><circle cx="-5" cy="-20" r="2" fill="#e8ac5a" />
    <path d="M-12-15H10L16-10V-1H-12Z" fill="#9d8cbe" />
    <rect x="7" y="-12" width="7" height="7" rx="2" fill="#d0f3f3" /><circle cx="12" cy="-9" r="1.5" fill="#31566c" />
    <path d="M13-2H17" stroke="#526381" strokeWidth="2" />
    <rect x="-11" y="1" width="20" height="13" rx="3" fill="#7e95b3" />
    <path d="M5 4L13 7H20M-5 14V20H2M6 14V20H13" fill="none" stroke="#5b6582" strokeWidth="4" />
    <circle cx="-2" cy="6" r="2" fill="#f6c66a" />
  </>,
  ball: <>
    <circle cx="0" cy="0" r="20" fill="#f2c060" />
    <path d="M-12-16Q-2 0-12 16M-19-4Q-3-14 12-16M-19 4Q-3 14 12 16" fill="none" stroke="#ce8d3c" strokeWidth="2" />
    <path d="M-4 0H12M6-6L13 0L6 6" fill="none" stroke="#634c81" strokeWidth="3" strokeLinecap="round" />
  </>,
  spaceship: <>
    <path d="M-15-5L-22 0L-15 5" fill="#edb459" />
    <path d="M-13-5Q-7-17 5-10L12-3" fill="#a9d9e5" />
    <path d="M-18-3Q-1-9 21 0Q9 10-15 7Z" fill="#9480b4" />
    <path d="M11-3L21 0L12 4Z" fill="#e5c4e7" />
    <circle cx="3" cy="-7" r="2" fill="#3c627c" /><path d="M-11 3H5" stroke="#edd184" strokeWidth="2.5" />
  </>,
};

export function MovingMotionObject({ objectId, name, x, facing }: { objectId: string; name: string; x: number; facing: 'left' | 'right' }) {
  return <g data-testid="moving-motion-object" data-object-id={objectId} data-facing={facing} transform={`translate(${x} 66)`} aria-label={`${name} facing ${facing}`}>
    <g transform={`scale(${facing === 'left' ? -1 : 1} 1)`} stroke="#354f68" strokeWidth="1.1" strokeLinejoin="round" strokeLinecap="round">
      {artwork[objectId] ?? artwork.car}
    </g>
  </g>;
}
