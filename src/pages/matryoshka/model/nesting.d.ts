import type { exerciseCriterion } from './rules.js';
import type { ScarfPattern } from './selection.js';

export type PrototypeDoll = {
  id: string;
  size: number;
  name: string;
  label: string;
  color: string;
};

export const prototypeDolls: ReadonlyArray<PrototypeDoll>;
export const nestingSizeLabels: Readonly<Record<number, string>>;
export function shuffleSlots(previous?: number[]): number[];

export type NestingLevelId = '3.1' | '3.2' | '3.3';
export type NestingDoll = {
  id: string;
  name: string;
  size: number;
  color: string;
  pattern: ScarfPattern;
};
export type NestingTask = {
  level: {
    id: NestingLevelId;
    title: string;
    criterion: (typeof exerciseCriterion)['size' | 'color' | 'pattern'];
    total: number;
    required: number;
    seconds: number;
  };
  dolls: NestingDoll[];
  solution: string[];
  condition: { color?: string; pattern?: ScarfPattern };
  instruction: string;
  signature: string;
};
export type NestingResult = {
  levelId: NestingLevelId;
  success: boolean;
  chain: string[];
  found: number;
  required: number;
  errors: number;
  score: number;
  elapsedMs: number;
};
export const nestingLevels: Record<NestingLevelId, NestingTask['level']>;
export function generateNestingTask(
  levelId: NestingLevelId,
  previousSignature?: string | null,
): NestingTask;
