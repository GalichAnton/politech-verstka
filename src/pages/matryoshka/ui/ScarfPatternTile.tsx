import type { ScarfPattern } from '../model/selection.js';

export function ScarfPatternTile({ id, pattern }: { id: string; pattern: ScarfPattern }) {
  return (
    <pattern id={id} width="16" height="16" patternUnits="userSpaceOnUse">
      {pattern === 'dots' && <circle cx="8" cy="8" r="2.8" fill="#a3473c" />}
      {pattern === 'stripes' && (
        <path d="M-4 4 4-4M0 16 16 0M12 20 20 12" fill="none" stroke="#88543b" strokeWidth="3" />
      )}
      {pattern === 'checks' && (
        <path d="M0 4h16M4 0v16M0 12h16M12 0v16" fill="none" stroke="#88543b" strokeWidth="1.5" />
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
  );
}
