import { DollPicture } from './DollPicture';

export function ResultCelebration() {
  return (
    <div className="matryoshka-celebration" aria-hidden="true">
      <div className="matryoshka-celebration-doll">
        <DollPicture pattern="flowers" />
      </div>
      <svg className="matryoshka-celebration-sparks" viewBox="0 0 240 180" focusable="false">
        <g className="matryoshka-celebration-spark-group matryoshka-celebration-spark-group-left">
          <path d="m60 31 7 10-7 10-7-10Z" fill="#c05245" />
          <circle cx="40" cy="69" r="4" fill="#dfb34e" />
          <g transform="translate(56 99)">
            <path
              d="M0-8c3-4 9-1 7 3 6 1 6 7 0 8 2 5-4 7-7 3-3 4-9 2-7-3-6-1-6-7 0-8-2-4 4-7 7-3Z"
              fill="#448477"
            />
            <circle r="2.5" fill="#fff1d6" />
          </g>
          <path d="m74 127 4 6-4 6-4-6Z" fill="#76569d" />
        </g>
        <g className="matryoshka-celebration-spark-group matryoshka-celebration-spark-group-right">
          <circle cx="171" cy="33" r="3" fill="#448477" />
          <g transform="translate(183 57)">
            <path
              d="M0-8c3-4 9-1 7 3 6 1 6 7 0 8 2 5-4 7-7 3-3 4-9 2-7-3-6-1-6-7 0-8-2-4 4-7 7-3Z"
              fill="#c05245"
            />
            <circle r="2.5" fill="#fff1d6" />
          </g>
          <path d="m199 83 5 8-5 8-5-8Z" fill="#76569d" />
          <circle cx="178" cy="120" r="4" fill="#dfb34e" />
        </g>
      </svg>
    </div>
  );
}
