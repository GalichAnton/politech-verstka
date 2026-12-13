import type { Campaign, campaignTotals, ExerciseResult } from './campaign.js';
import type { campaignRulesVersion } from './constants.js';
import type { PlayerProfile } from './profiles.js';

export type SavedAttempt = {
  id: string;
  profileId: string;
  rulesVersion: typeof campaignRulesVersion;
  completedAt: string;
  results: ExerciseResult[];
};
export type ResultsSession = {
  storageStatus: 'ready' | 'unavailable' | 'invalid';
  attempts: SavedAttempt[];
};
export type SaveOutcome = {
  status: 'saved' | 'failed';
  reason?: 'unavailable' | 'invalid' | 'incomplete' | 'profile' | 'conflict';
  session: ResultsSession;
  attemptId: string | null;
  isBest: boolean;
};
export { resultsStorageKey } from './constants.js';
export function readCampaignProgress(profileId: string): Campaign | null;
export function saveCampaignProgress(
  campaign: Campaign,
  expected: Campaign | null,
): 'saved' | 'conflict' | 'unavailable';
export function clearCampaignProgress(campaign: Campaign): boolean;
export function readResults(): ResultsSession;
export function compareResults(a: SavedAttempt, b: SavedAttempt): number;
export function personalResults(
  session: ResultsSession,
  profileId: string,
): { best: SavedAttempt | null; last: SavedAttempt | null; count: number };
export function buildLeaderboard(
  session: ResultsSession,
  profiles: readonly PlayerProfile[],
): {
  profile: PlayerProfile;
  attempt: SavedAttempt;
  totals: ReturnType<typeof campaignTotals>;
}[];
export function saveCompletedCampaign(campaign: Campaign): SaveOutcome;
export function restoreCampaign(attempt: SavedAttempt): Campaign;
