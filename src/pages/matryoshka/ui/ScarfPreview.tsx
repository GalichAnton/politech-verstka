import { useId } from 'react';

import { selectionPatterns } from '../model/constants.js';
import type { ScarfPattern } from '../model/selection.js';
import { ScarfPatternTile } from './ScarfPatternTile';

export function ScarfPreview({ pattern }: { pattern: ScarfPattern | null }) {
  const patternId = `scarf-preview-${useId().replaceAll(':', '')}`;
  const label = selectionPatterns.find((item) => item.id === pattern)?.label;
  return (
    <div className="matryoshka-scarf-preview">
      <div className="matryoshka-scarf-swatch" aria-hidden="true">
        {pattern ? (
          <svg viewBox="0 0 32 32" focusable="false">
            <defs>
              <ScarfPatternTile id={patternId} pattern={pattern} />
            </defs>
            <rect width="32" height="32" fill={`url(#${patternId})`} />
          </svg>
        ) : (
          <svg viewBox="0 0 32 32" focusable="false">
            <circle cx="14" cy="14" r="6" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="m18.5 18.5 5 5" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
          </svg>
        )}
      </div>
      <div>
        <strong>Лупа для платочка</strong>
        <p>{label ?? 'Наведи курсор на матрёшку.'}</p>
      </div>
    </div>
  );
}
