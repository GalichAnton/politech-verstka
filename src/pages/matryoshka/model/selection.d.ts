import type { exerciseCriterion } from './rules.js';

export type SelectionLevelId = '1.1' | '1.2' | '1.3' | '2.1' | '2.2' | '2.3';
export type ScarfPattern = 'dots' | 'stripes' | 'checks' | 'flowers';
export type SelectionLevel = {
  id: SelectionLevelId;
  title: string;
  criterion: (typeof exerciseCriterion)['color' | 'pattern' | 'nameAndColor' | 'colorAndPattern'];
  total: number;
  required: number;
  seconds: number;
  travel?: [number, number];
};
export type SelectionDoll = {
  id: string;
  name: string;
  color: string;
  pattern: ScarfPattern;
  size: number;
  motion?: { position: number; direction: number; seconds: number };
};
export type SelectionTask = {
  level: SelectionLevel;
  condition: { color?: string; pattern?: ScarfPattern; letter?: string };
  instruction: string;
  dolls: SelectionDoll[];
  signature: string;
};
export type SelectionResult = {
  levelId: SelectionLevelId;
  success: boolean;
  found: number;
  required: number;
  errors: number;
  score: number;
  elapsedMs: number;
};
export const selectionColors: ReadonlyArray<{
  id: string;
  label: string;
  phrase: string;
  value: string;
}>;
export const selectionPatterns: ReadonlyArray<{ id: ScarfPattern; label: string }>;
export const selectionLevels: Record<SelectionLevelId, SelectionLevel>;
export function generateSelectionTask(
  levelId: SelectionLevelId,
  previousSignature?: string | null,
): SelectionTask;
