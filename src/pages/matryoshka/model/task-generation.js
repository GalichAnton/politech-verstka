export { taskGenerationAttempts } from './constants.js';

export function pick(items, random) {
  return items[Math.floor(random() * items.length)];
}

export function pickOtherId(items, excludedId, random) {
  return pick(
    items.filter((item) => item.id !== excludedId),
    random,
  ).id;
}

export function shuffled(items, random) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

export function taskSignature(task) {
  return JSON.stringify([
    task.level.id,
    task.condition,
    task.dolls
      .map(({ name, color, pattern, size }) => [name, color, pattern, size].join(':'))
      .sort(),
  ]);
}
