export { millisecondsPerSecond, timerRefreshMs, urgentTimeMs } from './constants.js';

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
