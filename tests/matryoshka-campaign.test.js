import assert from 'node:assert/strict';
import test from 'node:test';

import {
  campaignOrder,
  campaignReducer,
  campaignTotals,
  createCampaign,
  nextTrainingExercise,
} from '../src/pages/matryoshka/model/campaign.js';
import { millisecondsPerSecond } from '../src/pages/matryoshka/model/constants.js';
import { nestingLevels, selectionLevels } from '../src/pages/matryoshka/model/exercise-config.js';

function resultFor(id, overrides = {}) {
  const nesting = id.startsWith('3.');
  const level = nesting ? nestingLevels[id] : selectionLevels[id];
  const required = nesting ? 2 : level.required;
  return {
    kind: nesting ? 'nesting' : 'selection',
    levelId: id,
    success: true,
    found: required,
    required,
    errors: 0,
    score: 100,
    elapsedMs: 1000.25,
    ...(nesting ? { chain: ['a', 'b', 'c'] } : {}),
    ...overrides,
  };
}
const act = (state, type, extra = {}) => campaignReducer(state, { type, id: state.id, ...extra });

test('campaign follows all nine stages; instructions and results require explicit actions', () => {
  assert.deepEqual(campaignOrder, ['1.1', '1.2', '1.3', '2.1', '2.2', '2.3', '3.1', '3.2', '3.3']);
  let run = createCampaign('run-1', 'player');
  assert.equal(run.phase, 'lesson');
  assert.equal(act(run, 'next'), run);
  assert.equal(act(run, 'finish', { result: resultFor('1.1') }), run);
  for (const [index, id] of campaignOrder.entries()) {
    assert.equal(run.index, index);
    assert.equal(run.phase, 'lesson');
    run = act(run, 'begin');
    assert.equal(act(run, 'begin'), run);
    assert.equal(act(run, 'next'), run);
    run = act(run, 'finish', { result: resultFor(id) });
    assert.equal(run.phase, 'result');
    assert.equal(run.results.length, index + 1);
    assert.equal(act(run, 'finish', { result: resultFor(id) }), run);
    run = act(run, 'next');
    assert.equal(act(run, 'next'), run);
  }
  assert.equal(run.phase, 'complete');
  assert.deepEqual(campaignTotals(run), {
    completed: 9,
    successes: 9,
    errors: 0,
    score: 900,
    elapsedMs: 9002.25,
  });
  assert.equal(act(run, 'begin'), run);
});

test('training follows campaign order within each mechanic and stops at its last exercise', () => {
  assert.deepEqual(campaignOrder.map(nextTrainingExercise), [
    '1.2',
    '1.3',
    undefined,
    '2.2',
    '2.3',
    undefined,
    '3.2',
    '3.3',
    undefined,
  ]);
});

test('timeouts continue to the next group and aggregate with successful tasks exactly once', () => {
  let run = createCampaign('mixed', 'player');
  for (const id of campaignOrder) {
    run = act(run, 'begin');
    const result = resultFor(
      id,
      id === '1.2'
        ? { success: false, found: 1, score: 0, elapsedMs: 50000 }
        : id === '1.1'
          ? { errors: 1, score: 90 }
          : {},
    );
    run = act(run, 'finish', { result });
    run = act(run, 'next');
  }
  assert.equal(run.phase, 'complete');
  assert.deepEqual(campaignTotals(run), {
    completed: 9,
    successes: 8,
    errors: 1,
    score: 790,
    elapsedMs: 58002,
  });
});

test('nine timeouts are a complete attempt with zero points and the sum of all time limits', () => {
  let run = createCampaign('timeouts', 'player');
  let totalLimitMs = 0;
  for (const id of campaignOrder) {
    const level = selectionLevels[id] ?? nestingLevels[id];
    const limitMs = level.seconds * millisecondsPerSecond;
    totalLimitMs += limitMs;
    run = act(run, 'begin');
    run = act(run, 'finish', {
      result: resultFor(id, {
        success: false,
        found: 0,
        score: 0,
        elapsedMs: limitMs,
      }),
    });
    run = act(run, 'next');
  }
  assert.equal(run.phase, 'complete');
  assert.deepEqual(campaignTotals(run), {
    completed: 9,
    successes: 0,
    errors: 0,
    score: 0,
    elapsedMs: totalLimitMs,
  });
});

test('success is independent of points when ten nesting errors reduce the score to zero', () => {
  let run = createCampaign('zero-success', 'player');
  for (const id of campaignOrder) {
    run = act(run, 'begin');
    run = act(run, 'finish', {
      result: resultFor(
        id,
        id === '3.1' ? { errors: 10, score: 0 } : { success: false, found: 0, score: 0 },
      ),
    });
    run = act(run, 'next');
  }
  assert.equal(campaignTotals(run).score, 0);
  assert.equal(campaignTotals(run).successes, 1);
});

test('abandoning discards progress; late callbacks and attempts from another run are ignored', () => {
  let run = act(createCampaign('old', 'player'), 'begin');
  assert.equal(
    campaignReducer(run, { type: 'create', id: 'replacement', profileId: 'other-player' }),
    run,
  );
  run = act(run, 'finish', { result: resultFor('1.1') });
  const discarded = act(run, 'abandon');
  assert.equal(discarded, null);
  assert.equal(
    campaignReducer(discarded, { type: 'finish', id: 'old', result: resultFor('1.1') }),
    null,
  );
  const next = campaignReducer(null, { type: 'create', id: 'new', profileId: 'player' });
  assert.equal(next.index, 0);
  assert.equal(next.results.length, 0);
  assert.equal(
    campaignReducer(next, { type: 'finish', id: 'old', result: resultFor('1.1') }),
    next,
  );
  assert.equal(campaignReducer(next, { type: 'abandon', id: 'old' }), next);
});

test('out-of-order, duplicate and inconsistent results cannot change the current campaign', () => {
  let run = act(createCampaign('validation', 'player'), 'begin');
  for (const invalid of [
    null,
    resultFor('1.2'),
    resultFor('1.1', { kind: 'nesting' }),
    resultFor('1.1', { score: 900 }),
    resultFor('1.1', { errors: -1 }),
    resultFor('1.1', { elapsedMs: NaN }),
    resultFor('1.1', { elapsedMs: selectionLevels['1.1'].seconds * millisecondsPerSecond + 1 }),
    resultFor('1.1', { found: 1 }),
    resultFor('1.1', { required: 99 }),
  ]) {
    assert.equal(act(run, 'finish', { result: invalid }), run);
  }
  run = act(act(run, 'finish', { result: resultFor('1.1') }), 'next');
  run = act(run, 'begin');
  assert.equal(act(run, 'finish', { result: resultFor('1.1') }), run);
});

test('finishing preserves previous state and copies nested chain data', () => {
  let run = createCampaign('immutability', 'player');
  for (const id of campaignOrder.slice(0, 6))
    run = act(act(act(run, 'begin'), 'finish', { result: resultFor(id) }), 'next');
  run = act(run, 'begin');
  const frozen = Object.freeze({ ...run, results: Object.freeze([...run.results]) });
  const result = resultFor('3.1');
  const finished = act(frozen, 'finish', { result });
  result.chain.push('outside');
  assert.equal(frozen.results.length, 6);
  assert.equal(finished.results.length, 7);
  assert.deepEqual(finished.results.at(-1).chain, ['a', 'b', 'c']);
});
