import { exerciseCriterion, scoreExercise } from './rules.js';
import { selectionColors, selectionNames, selectionPatterns } from './selection.js';
import {
  pick,
  pickOtherId,
  shuffled,
  taskGenerationAttempts,
  taskSignature,
} from './task-generation.js';

export const prototypeDolls = [
  { id: 'small', size: 1, name: 'Аня', label: 'Маленькая', color: '#c85b49' },
  { id: 'medium', size: 2, name: 'Мила', label: 'Средняя', color: '#448477' },
  { id: 'large', size: 3, name: 'Соня', label: 'Большая', color: '#75629b' },
];

const nestingSizes = prototypeDolls.map((doll) => doll.size);
export const nestingSizeLabels = Object.freeze(
  Object.fromEntries(prototypeDolls.map((doll) => [doll.size, doll.label])),
);
const chainLength = nestingSizes.length;
const distractorCount = 2;
export const nestingLevels = {
  3.1: {
    id: '3.1',
    title: 'Размер',
    criterion: exerciseCriterion.size,
    total: chainLength,
    required: chainLength,
    seconds: 60,
  },
  3.2: {
    id: '3.2',
    title: 'Размер и цвет',
    criterion: exerciseCriterion.color,
    total: chainLength + distractorCount,
    required: chainLength,
    seconds: 75,
  },
  3.3: {
    id: '3.3',
    title: 'Размер и платочек',
    criterion: exerciseCriterion.pattern,
    total: chainLength + distractorCount,
    required: chainLength,
    seconds: 90,
  },
};
const prototypeTask = {
  dolls: prototypeDolls,
  solution: prototypeDolls.map((doll) => doll.id),
  condition: {},
};

export function matchesNesting(doll, task) {
  return (
    (!task.condition.color || doll.color === task.condition.color) &&
    (!task.condition.pattern || doll.pattern === task.condition.pattern)
  );
}

export function generateNestingTask(levelId, previousSignature = null, random = Math.random) {
  const level = nestingLevels[levelId];
  if (!level) throw new Error('Unknown nesting level');
  const { criterion } = level;
  let task;
  for (let attempt = 0; attempt < taskGenerationAttempts; attempt += 1) {
    const color = pick(selectionColors, random);
    const pattern = pick(selectionPatterns, random);
    const condition =
      criterion === exerciseCriterion.color
        ? { color: color.id }
        : criterion === exerciseCriterion.pattern
          ? { pattern: pattern.id }
          : {};
    const names = shuffled(selectionNames.flat(), random);
    const dolls = Array.from({ length: level.total }, (_, index) => {
      const correct = index < level.required;
      return {
        id: `nest-${index}`,
        name: names[index],
        size: correct ? nestingSizes[index] : pick(nestingSizes, random),
        color: condition.color
          ? correct
            ? color.id
            : pickOtherId(selectionColors, color.id, random)
          : pick(selectionColors, random).id,
        pattern: condition.pattern
          ? correct
            ? pattern.id
            : pickOtherId(selectionPatterns, pattern.id, random)
          : pick(selectionPatterns, random).id,
      };
    });
    task = {
      level,
      condition,
      dolls: shuffled(dolls, random),
      solution: dolls.slice(0, level.required).map((doll) => doll.id),
      instruction:
        criterion === exerciseCriterion.color
          ? `Собери три матрёшки в ${color.phrase} сарафане: маленькую в среднюю, затем среднюю в большую.`
          : criterion === exerciseCriterion.pattern
            ? `Собери три матрёшки с платочком ${pattern.label.toLocaleLowerCase('ru')}: маленькую в среднюю, затем среднюю в большую.`
            : 'Собери три матрёшки: маленькую в среднюю, затем среднюю в большую. Цвет и платочек могут быть любыми.',
    };
    task.signature = taskSignature(task);
    if (task.signature !== previousSignature) return task;
  }
  // Changing an unused name preserves the exact solution, even with a constant RNG.
  task.dolls[0].name = selectionNames
    .flat()
    .find((name) => !task.dolls.some((doll) => doll.name === name));
  task.signature = taskSignature(task);
  return task;
}

export function createNestingState(task = prototypeTask) {
  return { chain: [task.solution[0]], errors: 0, complete: false };
}

// Rules use the chain, not DOM coordinates. Only its outer doll can be moved next.
export function attemptNesting(state, sourceId, targetId, task = prototypeTask) {
  const source = task.dolls.find((doll) => doll.id === sourceId);
  const target = task.dolls.find((doll) => doll.id === targetId);
  if (state.complete || state.expired || !source || !target || sourceId === targetId) {
    return { kind: 'ignored', state };
  }
  const activeId = state.chain.at(-1);
  const nextId = task.solution[state.chain.length];
  let message;
  if (!matchesNesting(source, task) || !matchesNesting(target, task)) {
    message = task.condition.color
      ? 'Выбери обе матрёшки нужного цвета сарафана.'
      : 'Выбери обе матрёшки с нужным узором платочка.';
  } else if (state.chain.includes(targetId)) {
    message = 'Принимающая матрёшка должна быть больше переносимой.';
  } else if (sourceId !== activeId) {
    message =
      state.chain.length === 1
        ? 'Начни с самой маленькой матрёшки.'
        : 'Теперь переноси собранную среднюю матрёшку.';
  } else if (targetId !== nextId) {
    message = 'Сначала вложи в следующую по размеру матрёшку: маленькую в среднюю.';
  }
  if (message) {
    return { kind: 'error', message, state: { ...state, errors: state.errors + 1 } };
  }
  const chain = [...state.chain, targetId];
  return {
    kind: 'accepted',
    state: { ...state, chain, complete: chain.length === task.solution.length },
  };
}

export function expireNesting(state) {
  return state.complete || state.expired ? state : { ...state, expired: true };
}

export function nestingResult(state, task, elapsedMs) {
  return {
    levelId: task.level.id,
    success: state.complete,
    chain: [...state.chain],
    found: state.chain.length - 1,
    required: task.solution.length - 1,
    errors: state.errors,
    score: scoreExercise(state.complete, state.errors),
    elapsedMs,
  };
}

export function shuffleSlots(previous = []) {
  const slots = shuffled(
    nestingSizes.map((_, index) => index),
    Math.random,
  );
  if (slots.every((slot, index) => slot === previous[index])) slots.push(slots.shift());
  return slots;
}
