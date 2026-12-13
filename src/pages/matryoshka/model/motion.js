import { millisecondsPerSecond } from './constants.js';

export function createBoardMotion(index, count, [minSeconds, maxSeconds], random) {
  const columns = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / columns);
  // Начальные точки распределены по полю. После старта каждая фигура свободно движется по обеим осям.
  function createAxisMotion(slot, slots) {
    return {
      position: (slot + random()) / slots,
      direction: random() < 0.5 ? -1 : 1,
      seconds: minSeconds + random() * (maxSeconds - minSeconds),
    };
  }
  return {
    x: createAxisMotion(index % columns, columns),
    y: createAxisMotion(Math.floor(index / columns), rows),
  };
}

// Треугольная волна отражает позицию на обеих границах оси. Время считается по активному таймеру.
export function motionPosition(motion, elapsedMs) {
  const phase =
    motion.position + (motion.direction * elapsedMs) / (motion.seconds * millisecondsPerSecond);
  const wrapped = ((phase % 2) + 2) % 2;
  return wrapped <= 1 ? wrapped : 2 - wrapped;
}

export function motionOffset(motion, elapsedMs, fieldSize, cardSize) {
  return motionPosition(motion, elapsedMs) * Math.max(0, fieldSize - cardSize);
}
