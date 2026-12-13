import type { campaignPhase, campaignRulesVersion } from './constants.js';
import type { NestingLevelId, NestingResult } from './nesting.js';
import type { SelectionLevelId, SelectionResult } from './selection.js';

export type ExerciseId = NestingLevelId | SelectionLevelId;
export type ExerciseResult =
  ({ kind: 'nesting' } & NestingResult) | ({ kind: 'selection' } & SelectionResult);
export type Campaign = {
  id: string;
  profileId: string;
  rulesVersion: typeof campaignRulesVersion;
  index: number;
  phase: (typeof campaignPhase)[keyof typeof campaignPhase];
  results: ExerciseResult[];
};
export type CampaignAction =
  | { type: 'create'; id: string; profileId: string }
  | { type: 'resume'; campaign: Campaign }
  | { type: 'begin' | 'next' | 'abandon'; id: string }
  | { type: 'finish'; id: string; result: ExerciseResult };
export { campaignPhase, campaignRulesVersion } from './constants.js';
export {
  campaignLength,
  campaignOrder,
  maxCampaignScore,
  trainingOrder,
} from './exercise-config.js';

export function isNestingExercise(id: ExerciseId): id is NestingLevelId;
export function nextTrainingExercise(id: ExerciseId): ExerciseId | undefined;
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
