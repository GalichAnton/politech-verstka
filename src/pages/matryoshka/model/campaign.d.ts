import type { NestingLevelId, NestingResult } from './nesting.js';
import type { SelectionLevelId, SelectionResult } from './selection.js';

export type ExerciseId = NestingLevelId | SelectionLevelId;
export type ExerciseResult =
  ({ kind: 'nesting' } & NestingResult) | ({ kind: 'selection' } & SelectionResult);
export type Campaign = {
  id: string;
  profileId: string;
  rulesVersion: 2;
  index: number;
  phase: (typeof campaignPhase)[keyof typeof campaignPhase];
  results: ExerciseResult[];
};
export type CampaignAction =
  | { type: 'create'; id: string; profileId: string }
  | { type: 'resume'; campaign: Campaign }
  | { type: 'begin' | 'next' | 'abandon'; id: string }
  | { type: 'finish'; id: string; result: ExerciseResult };
export const campaignOrder: readonly ExerciseId[];
export const campaignLength: number;
export const maxCampaignScore: number;
export const campaignPhase: Readonly<{
  lesson: 'lesson';
  playing: 'playing';
  result: 'result';
  complete: 'complete';
}>;
export const trainingOrder: Readonly<{
  find: readonly SelectionLevelId[];
  catch: readonly SelectionLevelId[];
  nest: readonly NestingLevelId[];
}>;
export function isNestingExercise(id: ExerciseId): id is NestingLevelId;
export function nextTrainingExercise(id: ExerciseId): ExerciseId | undefined;
export const campaignRulesVersion: 2;
export function isExerciseResult(value: unknown, levelId: ExerciseId): value is ExerciseResult;
export function createCampaign(id: string, profileId: string): Campaign;
export function campaignReducer(state: Campaign | null, action: CampaignAction): Campaign | null;
export function campaignTotals(campaign: Campaign): {
  completed: number;
  successes: number;
  errors: number;
  score: number;
  elapsedMs: number;
};
