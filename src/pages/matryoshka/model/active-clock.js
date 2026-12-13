export const millisecondsPerSecond = 1000;
export const timerRefreshMs = 200;
export const urgentTimeMs = 10 * millisecondsPerSecond;

export function formatActiveTime(elapsedMs) {
  return `${Math.ceil(elapsedMs / millisecondsPerSecond)} с`;
}

export function createActiveClock(durationMs, now = () => performance.now()) {
  let spent = 0;
  let started = null;
  function elapsed() {
    return Math.min(durationMs, spent + (started === null ? 0 : Math.max(0, now() - started)));
  }
  return {
    elapsed,
    remaining: () => Math.max(0, durationMs - elapsed()),
    resume() {
      if (started === null && spent < durationMs) started = now();
    },
    pause() {
      spent = elapsed();
      started = null;
    },
  };
}
