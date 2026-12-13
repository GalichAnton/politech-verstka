import type { exerciseCriterion } from './constants.js';

export type SelectionLevelId = '1.1' | '1.2' | '1.3' | '2.1' | '2.2' | '2.3';
export type ScarfPattern = 'dots' | 'stripes' | 'checks' | 'flowers';
export type SelectionLevel = {
  id: SelectionLevelId;
  title: string;
  criterion: (typeof exerciseCriterion)['color' | 'pattern' | 'nameAndColor' | 'colorAndPattern'];
  total: number;
  required: number;
  seconds: number;
  showScarfPreview?: boolean;
  travel?: [number, number];
};
type AxisMotion = { position: number; direction: number; seconds: number };
export type SelectionDoll = {
  id: string;
  name: string;
  color: string;
  pattern: ScarfPattern;
  size: number;
  motion?: { x: AxisMotion; y: AxisMotion };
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
export {
  selectionColors,
  selectionNames,
  selectionPatterns,
  selectionStatus,
} from './constants.js';
export { selectionLevels } from './exercise-config.js';
export function generateSelectionTask(
  levelId: SelectionLevelId,
  previousSignature?: string | null,
): SelectionTask;
