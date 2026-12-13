import { exerciseCriterion, scoreExercise } from './rules.js';
import {
  pick,
  pickOtherId,
  shuffled,
  taskGenerationAttempts,
  taskSignature,
} from './task-generation.js';

export const selectionColors = [
  { id: 'red', label: 'Красный', phrase: 'красном', value: '#c05245' },
  { id: 'blue', label: 'Синий', phrase: 'синем', value: '#326b9d' },
  { id: 'green', label: 'Зелёный', phrase: 'зелёном', value: '#448477' },
  { id: 'yellow', label: 'Жёлтый', phrase: 'жёлтом', value: '#c8a02a' },
  { id: 'purple', label: 'Фиолетовый', phrase: 'фиолетовом', value: '#76569d' },
  { id: 'orange', label: 'Оранжевый', phrase: 'оранжевом', value: '#c76827' },
];
export const selectionPatterns = [
  { id: 'dots', label: 'В горошек' },
  { id: 'stripes', label: 'В полоску' },
  { id: 'checks', label: 'В клетку' },
  { id: 'flowers', label: 'В цветочек' },
];
export const selectionNames = [
  ['Аня', 'Алла', 'Ася', 'Арина'],
  ['Вера', 'Валя', 'Варя', 'Вика'],
  ['Даша', 'Дина', 'Дора', 'Диана'],
  ['Лена', 'Лиза', 'Лада', 'Лилия'],
  ['Маша', 'Мила', 'Майя', 'Марина'],
  ['Соня', 'Света', 'Саша', 'Снежана'],
];
export const selectionLevels = {
  1.1: {
    id: '1.1',
    title: 'Цвет сарафана',
    criterion: exerciseCriterion.color,
    total: 6,
    required: 2,
    seconds: 40,
  },
  1.2: {
    id: '1.2',
    title: 'Узор платочка',
    criterion: exerciseCriterion.pattern,
    total: 8,
    required: 3,
    seconds: 50,
  },
  1.3: {
    id: '1.3',
    title: 'Имя и цвет',
    criterion: exerciseCriterion.nameAndColor,
    total: 10,
    required: 3,
    seconds: 60,
  },
  2.1: {
    id: '2.1',
    title: 'Цвет сарафана',
    criterion: exerciseCriterion.color,
    total: 6,
    required: 2,
    seconds: 45,
    travel: [8, 10],
  },
  2.2: {
    id: '2.2',
    title: 'Узор платочка',
    criterion: exerciseCriterion.pattern,
    total: 8,
    required: 3,
    seconds: 55,
    travel: [6, 8],
  },
  2.3: {
    id: '2.3',
    title: 'Цвет и платочек',
    criterion: exerciseCriterion.colorAndPattern,
    total: 10,
    required: 4,
    seconds: 65,
    travel: [4, 6],
  },
};

const dollScales = [0.92, 1, 1.08];
export const selectionStatus = Object.freeze({
  playing: 'playing',
  won: 'won',
  timeout: 'timeout',
});

export function matchesSelection(doll, task) {
  return (
    (!task.condition.color || doll.color === task.condition.color) &&
    (!task.condition.pattern || doll.pattern === task.condition.pattern) &&
    (!task.condition.letter || doll.name.startsWith(task.condition.letter))
  );
}
function buildTask(levelId, random) {
  const level = selectionLevels[levelId];
  if (!level) throw new Error('Unknown selection level');
  const color = pick(selectionColors, random);
  const pattern = pick(selectionPatterns, random);
  const group = pick(selectionNames, random);
  const { criterion } = level;
  const condition =
    criterion === exerciseCriterion.pattern
      ? { pattern: pattern.id }
      : criterion === exerciseCriterion.nameAndColor
        ? { color: color.id, letter: group[0][0] }
        : criterion === exerciseCriterion.colorAndPattern
          ? { color: color.id, pattern: pattern.id }
          : { color: color.id };
  let names;
  if (criterion === exerciseCriterion.nameAndColor) {
    const ownNames = shuffled(group, random);
    const otherNames = shuffled(
      selectionNames.flat().filter((name) => !name.startsWith(condition.letter)),
      random,
    );
    names = [...ownNames, ...otherNames].slice(0, level.total);
  } else names = shuffled(selectionNames.flat(), random).slice(0, level.total);
  const dolls = names.map((name, index) => {
    const correct = index < level.required;
    let dollColor = pick(selectionColors, random).id;
    let dollPattern = pick(selectionPatterns, random).id;
    if (criterion === exerciseCriterion.pattern)
      dollPattern = correct ? pattern.id : pickOtherId(selectionPatterns, pattern.id, random);
    else if (criterion === exerciseCriterion.color)
      dollColor = correct ? color.id : pickOtherId(selectionColors, color.id, random);
    else if (criterion === exerciseCriterion.colorAndPattern) {
      // After the complete matches, guarantee both kinds of partial matches.
      dollColor =
        correct || index === level.required
          ? color.id
          : pickOtherId(selectionColors, color.id, random);
      dollPattern =
        correct || index === level.required + 1
          ? pattern.id
          : pickOtherId(selectionPatterns, pattern.id, random);
    } else {
      // Three complete matches, one letter-only match and at least one color-only match.
      if (correct || index === group.length) dollColor = color.id;
      else if (index === level.required) dollColor = pickOtherId(selectionColors, color.id, random);
    }
    return {
      name,
      color: dollColor,
      pattern: dollPattern,
      size: pick(dollScales, random),
      ...(level.travel
        ? {
            motion: {
              position: random(),
              direction: random() < 0.5 ? -1 : 1,
              seconds: level.travel[0] + random() * (level.travel[1] - level.travel[0]),
            },
          }
        : {}),
    };
  });
  const instruction =
    criterion === exerciseCriterion.pattern
      ? `Найди всех матрёшек с платочком ${pattern.label.toLocaleLowerCase('ru')}.`
      : `Найди всех матрёшек в ${color.phrase} сарафане${condition.letter ? `, чьё имя начинается на ${condition.letter}` : ''}${condition.pattern ? ` и с платочком ${pattern.label.toLocaleLowerCase('ru')}` : ''}.`;
  return {
    level,
    condition,
    instruction,
    dolls: shuffled(dolls, random).map((doll, index) => ({ ...doll, id: `choice-${index}` })),
  };
}
export function generateSelectionTask(levelId, previousSignature = null, random = Math.random) {
  let task;
  for (let attempt = 0; attempt < taskGenerationAttempts; attempt += 1) {
    task = buildTask(levelId, random);
    task.signature = taskSignature(task);
    if (task.signature !== previousSignature) return task;
  }
  // Bounded fallback changes an irrelevant attribute without changing the solution.
  const doll = task.dolls[0];
  const { criterion } = task.level;
  if (criterion === exerciseCriterion.colorAndPattern) {
    const [, normalScale, enlargedScale] = dollScales;
    doll.size = doll.size === normalScale ? enlargedScale : normalScale;
  } else {
    const patternOnly = criterion === exerciseCriterion.pattern;
    const values = patternOnly ? selectionColors : selectionPatterns;
    const key = patternOnly ? 'color' : 'pattern';
    doll[key] =
      values[(values.findIndex((value) => value.id === doll[key]) + 1) % values.length].id;
  }
  task.signature = taskSignature(task);
  return task;
}

export function createSelectionState() {
  return { answered: [], found: 0, errors: 0, status: selectionStatus.playing };
}
export function selectDoll(state, task, id) {
  if (state.status !== selectionStatus.playing || state.answered.includes(id))
    return { state, correct: null };
  const doll = task.dolls.find((value) => value.id === id);
  if (!doll) return { state, correct: null };
  const correct = matchesSelection(doll, task);
  const found = state.found + Number(correct);
  return {
    correct,
    state: {
      answered: [...state.answered, id],
      found,
      errors: state.errors + Number(!correct),
      status: found === task.level.required ? selectionStatus.won : selectionStatus.playing,
    },
  };
}
export function expireSelection(state) {
  return state.status === selectionStatus.playing
    ? { ...state, status: selectionStatus.timeout }
    : state;
}
export function selectionResult(state, task, elapsedMs) {
  const success = state.status === selectionStatus.won;
  return {
    levelId: task.level.id,
    success,
    found: state.found,
    required: task.level.required,
    errors: state.errors,
    score: scoreExercise(success, state.errors),
    elapsedMs,
  };
}
export function selectionError(doll, task) {
  if (task.condition.letter && !doll.name.startsWith(task.condition.letter))
    return `Имя ${doll.name} начинается на ${doll.name[0]}, а нужна буква ${task.condition.letter}.`;
  if (task.condition.color && doll.color !== task.condition.color)
    return `У этой матрёшки другой цвет сарафана.`;
  return 'У этой матрёшки другой узор платочка.';
}
