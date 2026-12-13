import type { ExerciseId } from './campaign.js';
import type { NestingLevelId, NestingTask, PrototypeDoll } from './nesting.js';
import type { SelectionLevel, SelectionLevelId } from './selection.js';

export const selectionLevels: Record<SelectionLevelId, SelectionLevel>;
export const prototypeDolls: ReadonlyArray<PrototypeDoll>;
export const nestingSizes: readonly number[];
export const nestingSizeLabels: Readonly<Record<number, string>>;
export const nestingLevels: Record<NestingLevelId, NestingTask['level']>;
export const prototypeTask: {
  dolls: readonly PrototypeDoll[];
  solution: readonly string[];
  condition: NestingTask['condition'];
};

export const trainingOrder: Readonly<{
  find: readonly SelectionLevelId[];
  catch: readonly SelectionLevelId[];
  nest: readonly NestingLevelId[];
}>;
export const campaignOrder: readonly ExerciseId[];
export const campaignLength: number;
export const maxCampaignScore: number;
export const trainingSections: readonly {
  title: string;
  description: string;
  ids: readonly ExerciseId[];
}[];
export const selectionLesson: Record<SelectionLevel['criterion'], string>;
export const nestingLesson: Record<NestingTask['level']['criterion'], string>;
