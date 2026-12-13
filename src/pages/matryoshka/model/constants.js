// Очки и состояния игры

// Максимум очков за успешно выполненное задание без ошибок.
export const pointsPerExercise = 100;

// Штраф за одну ошибку. Применяется при успешном завершении задания.
export const pointsPerError = 10;

// Признаки, которыми конфиг задаёт правило выбора или вложения.
export const exerciseCriterion = Object.freeze({
  color: 'color',
  pattern: 'pattern',
  nameAndColor: 'name-and-color',
  colorAndPattern: 'color-and-pattern',
  size: 'size',
});

// Возможные состояния задания на выбор неподвижных или движущихся фигур.
export const selectionStatus = Object.freeze({
  playing: 'playing',
  won: 'won',
  timeout: 'timeout',
});

// Фазы полного прохождения, по которым модель разрешает игровые переходы.
export const campaignPhase = Object.freeze({
  lesson: 'lesson',
  playing: 'playing',
  result: 'result',
  complete: 'complete',
});

// Экран React, соответствующий каждой фазе полного прохождения.
export const campaignScreens = {
  [campaignPhase.lesson]: 'lesson',
  [campaignPhase.playing]: 'game',
  [campaignPhase.result]: 'result',
  [campaignPhase.complete]: 'summary',
};

// Таймер, движение и вложение

// Перевод между секундами в настройках задания и миллисекундами в таймере.
export const millisecondsPerSecond = 1000;

// Интервал обновления показаний игрового таймера в интерфейсе.
export const timerRefreshMs = 200;

// Остаток времени, при котором таймер визуально предупреждает игрока.
export const urgentTimeMs = 10 * millisecondsPerSecond;

// Сколько раз пробуем сгенерировать задание, отличное от предыдущего.
export const taskGenerationAttempts = 5;

// Варианты масштаба карточек в заданиях на выбор и ловлю.
export const dollScales = [0.92, 1, 1.08];

// Отступ от конца дорожки, который оставляет движущейся фигуре запас места.
export const trackEndInsetPx = 8;

// Минимальное смещение указателя в пикселях, чтобы начать перетаскивание.
export const dragThresholdPx = 6;

// Длительность вложения в миллисекундах. Синхронизирует анимацию CSS и паузу отсчёта.
export const nestingAnimationMs = 500;

// При меньшей ширине поля вложения используются компактные размеры.
export const compactBoardBreakpointPx = 520;

// Вертикальный отступ над и под рядами фигур на поле вложения.
export const boardPaddingPx = 8;

// Максимум колонок на поле вложения, даже если доступно больше места.
export const maxBoardColumns = 3;

// Минимальная ширина колонки и высота ряда на узком поле, в пикселях.
export const compactLayout = { minColumnWidth: 156, rowHeight: 320 };

// Минимальная ширина колонки и высота ряда на широком поле, в пикселях.
export const regularLayout = { minColumnWidth: 174, rowHeight: 360 };

// Справочники для генерации и отрисовки фигур

// Цвета сарафанов. id участвует в проверке, label — подпись, phrase — форма для инструкции, value — HEX.
export const selectionColors = [
  { id: 'red', label: 'Красный', phrase: 'красном', value: '#c05245' },
  { id: 'blue', label: 'Синий', phrase: 'синем', value: '#326b9d' },
  { id: 'green', label: 'Зелёный', phrase: 'зелёном', value: '#448477' },
  { id: 'yellow', label: 'Жёлтый', phrase: 'жёлтом', value: '#c8a02a' },
  { id: 'purple', label: 'Фиолетовый', phrase: 'фиолетовом', value: '#76569d' },
  { id: 'orange', label: 'Оранжевый', phrase: 'оранжевом', value: '#c76827' },
];

// Узоры платочков. SVG выбирает рисунок по id, а интерфейс выводит label.
export const selectionPatterns = [
  { id: 'dots', label: 'В горошек' },
  { id: 'stripes', label: 'В полоску' },
  { id: 'checks', label: 'В клетку' },
  { id: 'flowers', label: 'В цветочек' },
];

// Группы имён по первой букве. Для задания 1.3 выбирается целая группа.
export const selectionNames = [
  ['Аня', 'Алла', 'Ася', 'Арина'],
  ['Вера', 'Валя', 'Варя', 'Вика'],
  ['Даша', 'Дина', 'Дора', 'Диана'],
  ['Лена', 'Лиза', 'Лада', 'Лилия'],
  ['Маша', 'Мила', 'Майя', 'Марина'],
  ['Соня', 'Света', 'Саша', 'Снежана'],
];

// Профили, прогресс и рейтинг в localStorage

// Общий префикс ключей, чтобы данные игры не пересекались с данными других страниц.
const storageKeyPrefix = 'my-sosnovy-bor:matryoshka';

// Версия правил прохождения. Входит в ключи прогресса и архива результатов.
export const campaignRulesVersion = 2;

// Версия формата списка профилей и активного игрока.
export const profileFormatVersion = 1;

// Версия формата архива завершённых попыток.
export const resultsFormatVersion = 1;

// Версия формата контрольной точки незавершённой попытки.
export const progressFormatVersion = 1;

// Максимальное число символов в имени игрока.
export const maxPlayerNameLength = 24;

// Верхняя граница длины ID при чтении сохранённых результатов и прогресса.
export const maxStoredIdLength = 200;

// Ключ списка профилей и выбранного игрока.
export const profileStorageKey = `${storageKeyPrefix}:profiles:v${profileFormatVersion}`;

// Ключ архива текущей версии правил. Архивы прежних версий остаются в своих ключах.
export const resultsStorageKey = `${storageKeyPrefix}:results:rules-${campaignRulesVersion}:v${resultsFormatVersion}`;

// Основа ключа контрольной точки. К ней дописывается ID конкретного игрока.
export const progressStorageKeyPrefix = `${storageKeyPrefix}:progress:rules-${campaignRulesVersion}:v${progressFormatVersion}:`;
