import { useId } from 'react';

import type { ScarfPattern } from '../model/selection.js';

export function DollPicture({ pattern }: { pattern?: ScarfPattern }) {
  const patternId = `scarf-${useId().replaceAll(':', '')}`;
  return (
    <svg viewBox="0 0 160 240" aria-hidden="true" focusable="false">
      {pattern && (
        <defs>
          <pattern id={patternId} width="16" height="16" patternUnits="userSpaceOnUse">
            {pattern === 'dots' && <circle cx="8" cy="8" r="2.8" fill="#a3473c" />}
            {pattern === 'stripes' && (
              <path
                d="M-4 4 4-4M0 16 16 0M12 20 20 12"
                fill="none"
                stroke="#88543b"
                strokeWidth="3"
              />
            )}
            {pattern === 'checks' && (
              <path
                d="M0 4h16M4 0v16M0 12h16M12 0v16"
                fill="none"
                stroke="#88543b"
                strokeWidth="1.5"
              />
            )}
            {pattern === 'flowers' && (
              <g fill="#a3473c">
                <circle cx="8" cy="4" r="3" />
                <circle cx="8" cy="12" r="3" />
                <circle cx="4" cy="8" r="3" />
                <circle cx="12" cy="8" r="3" />
                <circle cx="8" cy="8" r="2.5" fill="#fff8e5" />
              </g>
            )}
          </pattern>
        </defs>
      )}
      <g className="matryoshka-doll-bottom">
        <path
          className="matryoshka-doll-body"
          d="M24 112h112c6 27 18 68 2 93-19 26-97 26-116 0-16-25-4-66 2-93Z"
        />
        <ellipse cx="80" cy="165" rx="32" ry="43" fill="#fff1d6" />
        <g fill="#dfb34e">
          <ellipse cx="80" cy="151" rx="8" ry="13" />
          <ellipse cx="80" cy="179" rx="8" ry="13" />
          <ellipse cx="66" cy="165" rx="13" ry="8" />
          <ellipse cx="94" cy="165" rx="13" ry="8" />
        </g>
        <circle cx="80" cy="165" r="9" fill="#a3473c" />
        <path
          d="M80 188v14m0-8c-11 0-14-6-14-6m14 10c11 0 14-6 14-6"
          fill="none"
          stroke="#5f8057"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path d="M24 113h112" fill="none" stroke="#4e3d38" strokeOpacity=".3" strokeWidth="3" />
      </g>
      <g className="matryoshka-doll-lid">
        <path
          fill="#efd08a"
          d="M24 112c-1-20 10-32 13-44C30 40 47 14 80 14s50 26 43 54c3 12 14 24 13 44Z"
        />
        {pattern && (
          <path
            fill={`url(#${patternId})`}
            d="M24 112c-1-20 10-32 13-44C30 40 47 14 80 14s50 26 43 54c3 12 14 24 13 44Z"
          />
        )}
        <path fill="#fff1d6" d="M50 76 36 107l44-12 44 12-14-31Z" />
        <ellipse cx="80" cy="56" rx="27" ry="30" fill="#f5ceb1" />
        <path d="M55 43c4-25 46-27 51 3-8-4-18-11-23-16-7 9-17 12-28 13Z" fill="#735038" />
        <g fill="#443a34">
          <circle cx="70" cy="56" r="2.5" />
          <circle cx="90" cy="56" r="2.5" />
        </g>
        <g fill="#e99080">
          <ellipse cx="64" cy="65" rx="5" ry="3" />
          <ellipse cx="96" cy="65" rx="5" ry="3" />
        </g>
        <path
          d="M74 71q6 6 12 0"
          fill="none"
          stroke="#a34c42"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path d="m80 87-9 10 9 9 9-9Z" fill="#a3473c" />
        <g fill="#fff8e5">
          <circle cx="40" cy="88" r="3" />
          <circle cx="120" cy="88" r="3" />
          <circle cx="51" cy="100" r="3" />
          <circle cx="109" cy="100" r="3" />
        </g>
      </g>
    </svg>
  );
}
