import assert from 'node:assert/strict';
import test from 'node:test';

import {
  campaignOrder,
  campaignReducer,
  campaignRulesVersion,
  campaignTotals,
} from '../src/pages/matryoshka/model/campaign.js';
import { nestingLevels } from '../src/pages/matryoshka/model/nesting.js';
import { profileStorageKey } from '../src/pages/matryoshka/model/profiles.js';
import {
  buildLeaderboard,
  clearCampaignProgress,
  compareResults,
  personalResults,
  readCampaignProgress,
  readResults,
  restoreCampaign,
  resultsStorageKey,
  saveCampaignProgress,
  saveCompletedCampaign,
} from '../src/pages/matryoshka/model/results.js';
import { selectionLevels } from '../src/pages/matryoshka/model/selection.js';

const profiles = [
  { id: 'p1', name: 'Игрок' },
  { id: 'p2', name: 'Соня' },
];
const date = '2026-11-21T10:00:00.000Z';
function memoryStorage() {
  return {
    data: new Map([
      [profileStorageKey, JSON.stringify({ version: 1, profiles, activeProfileId: 'p1' })],
    ]),
    writes: 0,
    denied: false,
    getItem(key) {
      return this.data.get(key) ?? null;
    },
    setItem(key, value) {
      if (this.denied) throw new Error('QuotaExceededError');
      this.writes += 1;
      this.data.set(key, value);
    },
    removeItem(key) {
      this.data.delete(key);
    },
  };
}
function makeCampaign(id = 'run-1', profileId = 'p1', settings = () => ({})) {
  return {
    id,
    profileId,
    rulesVersion: campaignRulesVersion,
    index: 8,
    phase: 'complete',
    results: campaignOrder.map((levelId) => {
      const nesting = levelId.startsWith('3.');
      const level = nesting ? nestingLevels[levelId] : selectionLevels[levelId];
      const {
        success = true,
        errors = 0,
        elapsedMs = success ? 1000.25 : level.seconds * 1000,
      } = settings(levelId);
      const required = nesting ? 2 : level.required;
      return {
        levelId,
        kind: nesting ? 'nesting' : 'selection',
        success,
        found: success ? required : 0,
        required,
        errors,
        score: success ? Math.max(0, 100 - errors * 10) : 0,
        elapsedMs,
        ...(nesting ? { chain: success ? ['one', 'two', 'three'] : ['one'] } : {}),
      };
    }),
  };
}
const save = (storage, run, at = date) => saveCompletedCampaign(run, () => storage, at);

test('progress resumes the first unfinished task and keeps previous scores and time', () => {
  const storage = memoryStorage();
  const getStorage = () => storage;
  const run = makeCampaign('run-1', 'p1', (id) => ({ errors: id === '1.1' ? 1 : 0 }));
  const afterFive = { ...run, index: 4, phase: 'result', results: run.results.slice(0, 5) };

  assert.equal(saveCampaignProgress(afterFive, null, getStorage), 'saved');
  const checkpoint = readCampaignProgress('p1', getStorage);
  assert.equal(checkpoint.phase, 'lesson');
  assert.equal(campaignOrder[checkpoint.index], '2.3');
  assert.deepEqual(checkpoint.results, afterFive.results);
  assert.equal(campaignTotals(checkpoint).score, 490);
  assert.equal(campaignTotals(checkpoint).elapsedMs, 5001.25);
  assert.equal(readCampaignProgress('p2', getStorage), null);
  assert.deepEqual(readResults(getStorage).attempts, []);

  const resumed = campaignReducer(null, { type: 'resume', campaign: checkpoint });
  const playing = campaignReducer(resumed, { type: 'begin', id: run.id });
  assert.equal(playing.index, 5);
  assert.equal(playing.phase, 'playing');
  assert.equal(playing.results.length, 5);
});

test('stale progress cannot replace a newer snapshot or recreate a discarded attempt', () => {
  const storage = memoryStorage();
  const getStorage = () => storage;
  const run = makeCampaign();
  const initial = { ...run, index: 0, phase: 'lesson', results: [] };
  const afterOne = { ...run, index: 0, phase: 'result', results: run.results.slice(0, 1) };
  assert.equal(saveCampaignProgress(initial, null, getStorage), 'saved');
  assert.equal(saveCampaignProgress(afterOne, initial, getStorage), 'saved');
  assert.equal(saveCampaignProgress(afterOne, initial, getStorage), 'conflict');
  assert.equal(clearCampaignProgress({ ...run, id: 'older-run' }, getStorage), true);
  assert.equal(readCampaignProgress('p1', getStorage).results.length, 1);
  assert.equal(clearCampaignProgress(run, getStorage), true);
  assert.equal(saveCampaignProgress(afterOne, initial, getStorage), 'conflict');
  assert.equal(readCampaignProgress('p1', getStorage), null);
});

test('the last result can be recovered for retry without duplicating an archived attempt', () => {
  const storage = memoryStorage();
  const getStorage = () => storage;
  const run = makeCampaign();
  assert.equal(saveCampaignProgress(run, null, getStorage), 'saved');
  storage.denied = true;
  assert.equal(save(storage, run).status, 'failed');
  const restored = readCampaignProgress('p1', getStorage);
  assert.equal(restored.phase, 'result');
  assert.equal(restored.index, 8);
  storage.denied = false;
  assert.equal(save(storage, restored).status, 'saved');
  assert.equal(save(storage, restored).status, 'saved');
  assert.equal(clearCampaignProgress(restored, getStorage), true);
  assert.equal(readCampaignProgress('p1', getStorage), null);
  assert.equal(readResults(getStorage).attempts.length, 1);
});

test('completed results and all nine details survive a storage round trip', () => {
  const storage = memoryStorage();
  const run = makeCampaign();
  const saved = save(storage, run);
  assert.equal(saved.status, 'saved');
  assert.equal(saved.isBest, true);
  assert.equal(storage.writes, 1);
  const loaded = readResults(() => storage);
  assert.deepEqual(loaded, saved.session);
  assert.deepEqual(loaded.attempts[0].results, run.results);
  assert.equal(loaded.attempts[0].completedAt, date);
  assert.deepEqual(campaignTotals(restoreCampaign(loaded.attempts[0])), campaignTotals(run));
  assert.equal(restoreCampaign(loaded.attempts[0]).phase, 'complete');
});

test('saving from the ninth task result works; duplicate retries never add a second record', () => {
  const storage = memoryStorage();
  const run = { ...makeCampaign(), phase: 'result' };
  save(storage, run);
  const raw = storage.getItem(resultsStorageKey);
  const again = save(storage, run, '2026-11-21T11:00:00.000Z');
  assert.equal(again.status, 'saved');
  assert.equal(again.session.attempts.length, 1);
  assert.equal(storage.writes, 1);
  assert.equal(storage.getItem(resultsStorageKey), raw);
  assert.equal(again.session.attempts[0].completedAt, date);
});

test('only complete, current-rule campaigns can be saved; training and partial attempts cannot', () => {
  const storage = memoryStorage();
  const complete = makeCampaign();
  for (const run of [
    null,
    complete.results[0],
    { ...complete, phase: 'playing' },
    { ...complete, phase: 'lesson' },
    { ...complete, index: 7 },
    { ...complete, results: complete.results.slice(0, 8) },
    { ...complete, rulesVersion: 1 },
  ]) {
    assert.equal(save(storage, run).status, 'failed');
    assert.equal(storage.writes, 0);
    assert.equal(storage.getItem(resultsStorageKey), null);
  }
});

test('personal best follows points, successes and exact active time; complete ties retain the earlier record', () => {
  const storage = memoryStorage();
  save(
    storage,
    makeCampaign('slower', 'p1', () => ({ elapsedMs: 1000.2 })),
  );
  save(
    storage,
    makeCampaign('faster', 'p1', () => ({ elapsedMs: 1000.1 })),
  );
  save(
    storage,
    makeCampaign('tied', 'p1', () => ({ elapsedMs: 1000.1 })),
    '2026-11-21T12:00:00.000Z',
  );
  const lower = save(
    storage,
    makeCampaign('lower', 'p1', () => ({ errors: 1, elapsedMs: 1 })),
  );
  const personal = personalResults(lower.session, 'p1');
  assert.equal(lower.isBest, false);
  assert.equal(personal.best.id, 'faster');
  assert.equal(personal.last.id, 'lower');
  assert.equal(personal.count, 4);
  const once = makeCampaign('one-success', 'p1', (id) => ({ success: id === '3.1' }));
  const twice = makeCampaign('two-successes', 'p1', (id) => ({
    success: ['3.1', '3.2'].includes(id),
    errors: 5,
  }));
  assert.equal(campaignTotals(once).score, campaignTotals(twice).score);
  assert.ok(compareResults(twice, once) < 0);
});

test('leaderboard has one best row per known player and orders equal players by achievement date', () => {
  const storage = memoryStorage();
  save(storage, makeCampaign('p1-first'), '2026-11-21T12:00:00.000Z');
  save(
    storage,
    makeCampaign('p1-worse', 'p1', () => ({ errors: 1 })),
  );
  const final = save(storage, makeCampaign('p2-first', 'p2'), '2026-11-21T11:00:00.000Z');
  const frozen = Object.freeze({
    ...final.session,
    attempts: Object.freeze([...final.session.attempts]),
  });
  assert.deepEqual(
    buildLeaderboard(frozen, profiles).map((row) => row.profile.id),
    ['p2', 'p1'],
  );
  assert.equal(buildLeaderboard(frozen, [profiles[0]]).length, 1);
  assert.equal(buildLeaderboard(frozen, [profiles[0]])[0].attempt.id, 'p1-first');
  assert.equal(frozen.attempts.length, 3);
});

test('all timeouts and successful zero-point nesting are still valid completed records', () => {
  const storage = memoryStorage();
  const timeout = save(
    storage,
    makeCampaign('zero', 'p1', () => ({ success: false })),
  );
  assert.equal(timeout.status, 'saved');
  assert.equal(campaignTotals(timeout.session.attempts[0]).score, 0);
  const successfulZero = save(
    storage,
    makeCampaign('zero-success', 'p1', (id) => ({
      success: id === '3.1',
      errors: id === '3.1' ? 10 : 0,
    })),
  );
  assert.equal(successfulZero.isBest, true);
  assert.equal(campaignTotals(successfulZero.session.attempts[1]).successes, 1);
});

test('corrupt, unknown-version, duplicate and inconsistent archives are preserved without writes', () => {
  const validStorage = memoryStorage();
  save(validStorage, makeCampaign());
  const valid = JSON.parse(validStorage.getItem(resultsStorageKey));
  const changed = (edit) => {
    const value = structuredClone(valid);
    edit(value);
    return JSON.stringify(value);
  };
  for (const raw of [
    '{broken',
    'null',
    '{"version":2,"attempts":[]}',
    changed((value) => {
      value.rulesVersion = 1;
    }),
    changed((value) => {
      value.attempts.push(value.attempts[0]);
    }),
    changed((value) => {
      value.attempts[0].results[0].score = 999;
    }),
    changed((value) => {
      value.attempts[0].results[6].chain = ['one', 'one', 'three'];
    }),
    changed((value) => {
      value.attempts[0].results[0].elapsedMs = -1;
    }),
    changed((value) => {
      value.attempts[0].completedAt = 'tomorrow';
    }),
    changed((value) => {
      value.attempts[0].results.reverse();
    }),
  ]) {
    const storage = memoryStorage();
    storage.data.set(resultsStorageKey, raw);
    assert.equal(readResults(() => storage).storageStatus, 'invalid');
    assert.equal(save(storage, makeCampaign('new')).reason, 'invalid');
    assert.equal(storage.writes, 0);
    assert.equal(storage.getItem(resultsStorageKey), raw);
  }
});

test('unavailable storage and quota failures keep saved data; a later retry saves only once', () => {
  const denied = () => {
    throw new Error('SecurityError');
  };
  assert.equal(readResults(denied).storageStatus, 'unavailable');
  assert.equal(saveCompletedCampaign(makeCampaign(), denied).status, 'failed');
  const storage = memoryStorage();
  save(storage, makeCampaign('old'));
  const original = storage.getItem(resultsStorageKey);
  storage.denied = true;
  const failure = save(storage, makeCampaign('new'));
  assert.equal(failure.reason, 'unavailable');
  assert.equal(failure.session.attempts.length, 1);
  assert.equal(storage.getItem(resultsStorageKey), original);
  storage.denied = false;
  assert.equal(save(storage, makeCampaign('new')).session.attempts.length, 2);
  assert.equal(save(storage, makeCampaign('new')).session.attempts.length, 2);
});

test('an unsaved or damaged profile cannot create orphan result records', () => {
  for (const raw of [
    null,
    '{broken',
    JSON.stringify({ version: 1, profiles: [], activeProfileId: null }),
  ]) {
    const storage = memoryStorage();
    if (raw === null) storage.data.delete(profileStorageKey);
    else storage.data.set(profileStorageKey, raw);
    assert.equal(save(storage, makeCampaign()).reason, 'profile');
    assert.equal(storage.writes, 0);
  }
});

test('fresh reads preserve newer attempts, and reused IDs with changed results cannot overwrite them', () => {
  const storage = memoryStorage();
  const stale = readResults(() => storage);
  save(storage, makeCampaign('other-tab', 'p2'));
  assert.equal(stale.attempts.length, 0);
  const saved = save(storage, makeCampaign('current'));
  assert.equal(saved.session.attempts.length, 2);
  const raw = storage.getItem(resultsStorageKey);
  assert.equal(
    save(
      storage,
      makeCampaign('current', 'p1', () => ({ errors: 1 })),
    ).reason,
    'conflict',
  );
  assert.equal(storage.getItem(resultsStorageKey), raw);
});
