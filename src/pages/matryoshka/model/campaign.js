import { millisecondsPerSecond } from './active-clock.js';
import { nestingLevels } from './nesting.js';
import { pointsPerExercise, scoreExercise } from './rules.js';
import { selectionLevels } from './selection.js';

export const campaignRulesVersion = 2;

export const campaignPhase = Object.freeze({
  lesson: 'lesson',
  playing: 'playing',
  result: 'result',
  complete: 'complete',
});

const selection = Object.values(selectionLevels);
export const trainingOrder = Object.freeze({
  find: Object.freeze(selection.filter((level) => !level.travel).map((level) => level.id)),
  catch: Object.freeze(selection.filter((level) => level.travel).map((level) => level.id)),
  nest: Object.freeze(Object.values(nestingLevels).map((level) => level.id)),
});
const trainingGroups = Object.values(trainingOrder);
export const campaignOrder = Object.freeze(trainingGroups.flat());
export const campaignLength = campaignOrder.length;
export const maxCampaignScore = campaignLength * pointsPerExercise;

export function isNestingExercise(id) {
  return Object.hasOwn(nestingLevels, id);
}

export function nextTrainingExercise(id) {
  const group = trainingGroups.find((levels) => levels.includes(id));
  return group ? group[group.indexOf(id) + 1] : undefined;
}

export function createCampaign(id, profileId) {
  return {
    id,
    profileId,
    rulesVersion: campaignRulesVersion,
    index: 0,
    phase: campaignPhase.lesson,
    results: [],
  };
}

export function isExerciseResult(result, id) {
  if (!result || typeof result !== 'object') return false;
  const nesting = isNestingExercise(id);
  if (!nesting && !Object.hasOwn(selectionLevels, id)) return false;
  const level = nesting ? nestingLevels[id] : selectionLevels[id];
  const required = nesting ? level.required - 1 : level.required;
  return (
    result.levelId === id &&
    result.kind === (nesting ? 'nesting' : 'selection') &&
    typeof result.success === 'boolean' &&
    Number.isSafeInteger(result.errors) &&
    result.errors >= 0 &&
    Number.isInteger(result.found) &&
    result.found >= 0 &&
    result.found <= required &&
    result.required === required &&
    result.success === (result.found === required) &&
    result.score === scoreExercise(result.success, result.errors) &&
    Number.isFinite(result.elapsedMs) &&
    result.elapsedMs >= 0 &&
    result.elapsedMs <= level.seconds * millisecondsPerSecond
  );
}

// Phase and attempt ID reject duplicate, out-of-order and late controller notifications.
export function campaignReducer(state, action) {
  if (action.type === 'resume') {
    return !state || state.phase === campaignPhase.complete ? action.campaign : state;
  }
  if (action.type === 'create') {
    return !state || state.phase === campaignPhase.complete
      ? createCampaign(action.id, action.profileId)
      : state;
  }
  if (!state || action.id !== state.id) return state;
  if (action.type === 'abandon') return null;
  if (action.type === 'begin' && state.phase === campaignPhase.lesson)
    return { ...state, phase: campaignPhase.playing };
  if (
    action.type === 'finish' &&
    state.phase === campaignPhase.playing &&
    isExerciseResult(action.result, campaignOrder[state.index])
  ) {
    const result = {
      ...action.result,
      ...(action.result.chain ? { chain: [...action.result.chain] } : {}),
    };
    return { ...state, phase: campaignPhase.result, results: [...state.results, result] };
  }
  if (action.type === 'next' && state.phase === campaignPhase.result) {
    return state.index === campaignLength - 1
      ? { ...state, phase: campaignPhase.complete }
      : { ...state, index: state.index + 1, phase: campaignPhase.lesson };
  }
  return state;
}

export function campaignTotals(campaign) {
  return campaign.results.reduce(
    (total, result) => ({
      completed: total.completed + 1,
      successes: total.successes + Number(result.success),
      errors: total.errors + result.errors,
      score: total.score + result.score,
      elapsedMs: total.elapsedMs + result.elapsedMs,
    }),
    { completed: 0, successes: 0, errors: 0, score: 0, elapsedMs: 0 },
  );
}
