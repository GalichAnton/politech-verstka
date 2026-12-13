export const millisecondsPerSecond: number;
export const timerRefreshMs: number;
export const urgentTimeMs: number;
export function formatActiveTime(elapsedMs: number): string;
export function createActiveClock(
  durationMs: number,
  now?: () => number,
): {
  elapsed(): number;
  remaining(): number;
  resume(): void;
  pause(): void;
};
