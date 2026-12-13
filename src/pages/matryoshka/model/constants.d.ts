import type { ScarfPattern } from './selection.js';

export const pointsPerExercise: number;
export const pointsPerError: number;
export const exerciseCriterion: Readonly<{
  color: 'color';
  pattern: 'pattern';
  nameAndColor: 'name-and-color';
  colorAndPattern: 'color-and-pattern';
  size: 'size';
}>;
export const selectionStatus: Readonly<{
  playing: 'playing';
  won: 'won';
  timeout: 'timeout';
}>;
export const campaignPhase: Readonly<{
  lesson: 'lesson';
  playing: 'playing';
  result: 'result';
  complete: 'complete';
}>;
export const campaignScreens: Readonly<{
  lesson: 'lesson';
  playing: 'game';
  result: 'result';
  complete: 'summary';
}>;

export const millisecondsPerSecond: number;
export const timerRefreshMs: number;
export const urgentTimeMs: number;
export const taskGenerationAttempts: number;
export const dollScales: readonly number[];
export const movingBoardInsetPx: number;
export const dragThresholdPx: number;
export const nestingAnimationMs: number;
export const compactBoardBreakpointPx: number;
export const boardPaddingPx: number;
export const maxBoardColumns: number;
export const compactLayout: { minColumnWidth: number; rowHeight: number };
export const regularLayout: { minColumnWidth: number; rowHeight: number };

export const selectionColors: ReadonlyArray<{
  id: string;
  label: string;
  phrase: string;
  value: string;
}>;
export const selectionPatterns: ReadonlyArray<{ id: ScarfPattern; label: string }>;
export const selectionNames: readonly (readonly string[])[];

export const campaignRulesVersion: 2;
export const profileFormatVersion: number;
export const resultsFormatVersion: number;
export const progressFormatVersion: number;
export const maxPlayerNameLength: number;
export const maxStoredIdLength: number;
export const profileStorageKey: string;
export const resultsStorageKey: string;
export const progressStorageKeyPrefix: string;
