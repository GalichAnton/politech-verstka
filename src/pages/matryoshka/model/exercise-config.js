import { exerciseCriterion, pointsPerExercise } from './constants.js';

// Задания 1.x и 2.x используют одну модель выбора.
// id — идентификатор задания, title — название, criterion — проверяемый признак.
// total — число фигур на поле, required — сколько фигур должны подходить.
// seconds — лимит времени. travel — диапазон времени прохода между краями поля по одной оси.
// showScarfPreview — показывает крупный образец узора при наведении на фигуру.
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
    showScarfPreview: true,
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

// Размеры цепочки в порядке вложения. label используется в подписи к фигуре.
export const prototypeDolls = [
  { id: 'small', size: 1, name: 'Аня', label: 'Маленькая', color: '#c85b49' },
  { id: 'medium', size: 2, name: 'Мила', label: 'Средняя', color: '#448477' },
  { id: 'large', size: 3, name: 'Соня', label: 'Большая', color: '#75629b' },
];

// Числовые размеры, из которых генератор строит цепочку и выбирает отвлекающие фигуры.
export const nestingSizes = prototypeDolls.map((doll) => doll.size);

// Названия размеров для карточек и подсказок контроллера.
export const nestingSizeLabels = Object.freeze(
  Object.fromEntries(prototypeDolls.map((doll) => [doll.size, doll.label])),
);

// Число подходящих фигур. Для такой цепочки нужно на одно вложение меньше.
const chainLength = nestingSizes.length;

// Дополнительные фигуры с неподходящим цветом или узором в заданиях 3.2 и 3.3.
const distractorCount = 2;

// Задания 3.x. required здесь означает длину цепочки, total включает отвлекающие фигуры.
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

// Готовая цепочка для вызовов модели вложения без сгенерированного задания.
export const prototypeTask = {
  dolls: prototypeDolls,
  solution: prototypeDolls.map((doll) => doll.id),
  condition: {},
};

// Список настроек выбора в порядке заданий, без ключей объекта.
const selection = Object.values(selectionLevels);

// Группы тренировок строятся из настроек. Наличие travel выделяет движущиеся задания.
export const trainingOrder = Object.freeze({
  find: Object.freeze(selection.filter((level) => !level.travel).map((level) => level.id)),
  catch: Object.freeze(selection.filter((level) => level.travel).map((level) => level.id)),
  nest: Object.freeze(Object.values(nestingLevels).map((level) => level.id)),
});

// Порядок полного прохождения: сначала выбор, затем ловля, затем вложение.
export const campaignOrder = Object.freeze(Object.values(trainingOrder).flat());

// Количество заданий в полном прохождении.
export const campaignLength = campaignOrder.length;

// Максимум очков за полное прохождение без ошибок.
export const maxCampaignScore = campaignLength * pointsPerExercise;

// Группы и подписи на экране выбора тренировки.
export const trainingSections = [
  {
    title: 'Найди матрёшек',
    description: 'Выбор по цвету, платочку и имени.',
    ids: trainingOrder.find,
  },
  {
    title: 'Поймай нужную',
    description: 'Поиск подходящих движущихся фигур.',
    ids: trainingOrder.catch,
  },
  {
    title: 'Собери матрёшку',
    description: 'Всегда три подходящие матрёшки и два вложения.',
    ids: trainingOrder.nest,
  },
];

// Вступительная подсказка для задания на выбор или ловлю по признаку из конфига.
export const selectionLesson = {
  [exerciseCriterion.color]: 'Смотри на цвет сарафана. Платочки и имена могут быть разными.',
  [exerciseCriterion.pattern]:
    'Смотри на узор платочка: горошек, полоску, клетку или цветочек. Цвет сарафана не влияет на ответ.',
  [exerciseCriterion.colorAndPattern]:
    'Проверь сразу два признака: цвет сарафана и узор платочка. Совпадения только одного признака недостаточно.',
  [exerciseCriterion.nameAndColor]:
    'Проверь сразу два признака: первую букву имени и цвет сарафана. Совпадения только одного признака недостаточно.',
};

// Вступительная подсказка для задания на вложение по признаку из конфига.
export const nestingLesson = {
  [exerciseCriterion.size]:
    'Собери все три фигуры по размеру. Цвета, платочки и имена могут быть разными.',
  [exerciseCriterion.color]:
    'Выбери три матрёшки заданного цвета сарафана и собери их по размеру. Две фигуры другого цвета оставь снаружи.',
  [exerciseCriterion.pattern]:
    'Выбери три матрёшки с заданным узором платочка и собери их по размеру. Две фигуры с другим узором оставь снаружи.',
};
