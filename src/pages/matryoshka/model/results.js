import {
  campaignLength,
  campaignOrder,
  campaignPhase,
  campaignRulesVersion,
  campaignTotals,
  isExerciseResult,
} from './campaign.js';
import { readProfileSession } from './profiles.js';

const resultsFormatVersion = 1;
const progressFormatVersion = 1;
const maxStoredIdLength = 200;
// A new rules version gets a separate archive; older archives are never overwritten.
export const resultsStorageKey = `my-sosnovy-bor:matryoshka:results:rules-${campaignRulesVersion}:v${resultsFormatVersion}`;
const defaultStorage = () => globalThis.localStorage;
const validId = (value) =>
  typeof value === 'string' && value.length > 0 && value.length <= maxStoredIdLength;
const progressKey = (profileId) =>
  `my-sosnovy-bor:matryoshka:progress:rules-${campaignRulesVersion}:v${progressFormatVersion}:${profileId}`;

function copyResult(result) {
  return {
    levelId: result.levelId,
    kind: result.kind,
    success: result.success,
    found: result.found,
    required: result.required,
    errors: result.errors,
    score: result.score,
    elapsedMs: result.elapsedMs,
    ...(result.kind === 'nesting' ? { chain: [...result.chain] } : {}),
  };
}

function hasValidResults(value) {
  return (
    Array.isArray(value.results) &&
    value.results.length <= campaignLength &&
    campaignOrder.slice(0, value.results.length).every((id, index) => {
      const result = value.results[index];
      if (!isExerciseResult(result, id)) return false;
      return (
        result.kind !== 'nesting' ||
        (Array.isArray(result.chain) &&
          result.chain.length === result.found + 1 &&
          result.chain.every(validId) &&
          new Set(result.chain).size === result.chain.length)
      );
    }) &&
    Number.isSafeInteger(campaignTotals(value).errors)
  );
}

function normalizeProgress(value) {
  if (
    !value ||
    !validId(value.id) ||
    !validId(value.profileId) ||
    value.rulesVersion !== campaignRulesVersion ||
    !hasValidResults(value)
  )
    return null;
  return {
    id: value.id,
    profileId: value.profileId,
    rulesVersion: campaignRulesVersion,
    results: value.results.map(copyResult),
  };
}

function normalizeAttempt(value) {
  const progress = normalizeProgress(value);
  if (
    !progress ||
    progress.results.length !== campaignLength ||
    typeof value.completedAt !== 'string' ||
    !Number.isFinite(Date.parse(value.completedAt)) ||
    new Date(value.completedAt).toISOString() !== value.completedAt
  )
    return null;
  return { ...progress, completedAt: value.completedAt };
}

function loadProgress(storage, profileId) {
  const raw = storage.getItem(progressKey(profileId));
  if (raw === null) return null;
  try {
    const data = JSON.parse(raw);
    return data?.version === progressFormatVersion && data.profileId === profileId
      ? normalizeProgress(data)
      : null;
  } catch {
    return null;
  }
}

export function readCampaignProgress(profileId, getStorage = defaultStorage) {
  try {
    const progress = loadProgress(getStorage(), profileId);
    if (!progress) return null;
    const count = progress.results.length;
    return {
      ...progress,
      index: Math.min(count, campaignLength - 1),
      phase: count === campaignLength ? campaignPhase.result : campaignPhase.lesson,
    };
  } catch {
    return null;
  }
}

export function saveCampaignProgress(campaign, expected, getStorage = defaultStorage) {
  const progress = normalizeProgress(campaign);
  if (!progress) return 'unavailable';
  try {
    const storage = getStorage();
    const current = loadProgress(storage, progress.profileId);
    if (JSON.stringify(current) !== JSON.stringify(expected && normalizeProgress(expected))) {
      return 'conflict';
    }
    storage.setItem(
      progressKey(progress.profileId),
      JSON.stringify({ version: progressFormatVersion, ...progress }),
    );
    return 'saved';
  } catch {
    return 'unavailable';
  }
}

export function clearCampaignProgress(campaign, getStorage = defaultStorage) {
  try {
    const storage = getStorage();
    if (loadProgress(storage, campaign.profileId)?.id === campaign.id) {
      storage.removeItem(progressKey(campaign.profileId));
    }
    return true;
  } catch {
    return false;
  }
}

export function readResults(getStorage = defaultStorage) {
  let raw;
  try {
    raw = getStorage().getItem(resultsStorageKey);
  } catch {
    return { storageStatus: 'unavailable', attempts: [] };
  }
  if (raw === null) return { storageStatus: 'ready', attempts: [] };
  try {
    const data = JSON.parse(raw);
    if (
      !data ||
      data.version !== resultsFormatVersion ||
      data.rulesVersion !== campaignRulesVersion ||
      !Array.isArray(data.attempts)
    )
      throw new Error('Invalid archive');
    const ids = new Set();
    const attempts = data.attempts.map((value) => {
      const attempt = normalizeAttempt(value);
      if (!attempt || ids.has(attempt.id)) throw new Error('Invalid attempt');
      ids.add(attempt.id);
      return attempt;
    });
    return { storageStatus: 'ready', attempts };
  } catch {
    return { storageStatus: 'invalid', attempts: [] };
  }
}

// Negative means a is better; equal metrics keep the previously achieved personal best.
export function compareResults(a, b) {
  const first = campaignTotals(a);
  const second = campaignTotals(b);
  return (
    second.score - first.score ||
    second.successes - first.successes ||
    first.elapsedMs - second.elapsedMs
  );
}

export function personalResults(session, profileId) {
  let best = null;
  let last = null;
  let count = 0;
  for (const attempt of session.attempts) {
    if (attempt.profileId !== profileId || attempt.rulesVersion !== campaignRulesVersion) continue;
    count += 1;
    last = attempt;
    if (!best || compareResults(attempt, best) < 0) best = attempt;
  }
  return { best, last, count };
}

export function buildLeaderboard(session, profiles) {
  return profiles
    .flatMap((profile) => {
      const { best } = personalResults(session, profile.id);
      return best ? [{ profile, attempt: best, totals: campaignTotals(best) }] : [];
    })
    .sort(
      (a, b) =>
        compareResults(a.attempt, b.attempt) ||
        Date.parse(a.attempt.completedAt) - Date.parse(b.attempt.completedAt),
    );
}

export function saveCompletedCampaign(
  campaign,
  getStorage = defaultStorage,
  completedAt = new Date().toISOString(),
) {
  // Always reread the archive before saving so stale screen data cannot erase newer attempts.
  const session = readResults(getStorage);
  const fail = (reason) => ({
    status: 'failed',
    reason,
    session,
    attemptId: campaign?.id ?? null,
    isBest: false,
  });
  const finished =
    campaign &&
    campaign.index === campaignLength - 1 &&
    (campaign.phase === campaignPhase.complete || campaign.phase === campaignPhase.result);
  const attempt = finished ? normalizeAttempt({ ...campaign, completedAt }) : null;
  if (!attempt) return fail('incomplete');
  if (session.storageStatus !== 'ready') return fail(session.storageStatus);
  const profiles = readProfileSession(getStorage);
  if (
    profiles.storageStatus !== 'ready' ||
    !profiles.profiles.some((profile) => profile.id === attempt.profileId)
  )
    return fail('profile');
  const existing = session.attempts.find((value) => value.id === attempt.id);
  if (
    existing &&
    (existing.profileId !== attempt.profileId ||
      JSON.stringify(existing.results) !== JSON.stringify(attempt.results))
  )
    return fail('conflict');
  const next = existing
    ? session
    : { storageStatus: 'ready', attempts: [...session.attempts, attempt] };
  if (!existing) {
    try {
      getStorage().setItem(
        resultsStorageKey,
        JSON.stringify({
          version: resultsFormatVersion,
          rulesVersion: campaignRulesVersion,
          attempts: next.attempts,
        }),
      );
    } catch {
      return fail('unavailable');
    }
  }
  return {
    status: 'saved',
    session: next,
    attemptId: attempt.id,
    isBest: personalResults(next, attempt.profileId).best.id === attempt.id,
  };
}

export function restoreCampaign(attempt) {
  return {
    id: attempt.id,
    profileId: attempt.profileId,
    rulesVersion: attempt.rulesVersion,
    index: campaignLength - 1,
    phase: campaignPhase.complete,
    results: attempt.results.map(copyResult),
  };
}
