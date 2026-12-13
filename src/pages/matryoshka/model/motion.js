import { millisecondsPerSecond } from './active-clock.js';

// A triangular wave: 0 and 1 are the corridor edges. Time is active game time.
export function motionPosition(motion, elapsedMs) {
  const phase =
    motion.position + (motion.direction * elapsedMs) / (motion.seconds * millisecondsPerSecond);
  const wrapped = ((phase % 2) + 2) % 2;
  return wrapped <= 1 ? wrapped : 2 - wrapped;
}

export function motionOffset(motion, elapsedMs, corridorWidth, dollWidth) {
  return motionPosition(motion, elapsedMs) * Math.max(0, corridorWidth - dollWidth);
}
