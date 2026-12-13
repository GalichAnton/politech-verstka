import assert from 'node:assert/strict';
import test from 'node:test';

import {
  chooseProfile,
  enterProfile,
  normalizePlayerName,
  profileStorageKey,
  readProfileSession,
  saveProfileSession,
  validatePlayerName,
} from '../src/pages/matryoshka/model/profiles.js';

function memoryStorage(raw = null) {
  return {
    raw,
    getItem(key) {
      assert.equal(key, profileStorageKey);
      return this.raw;
    },
    setItem(key, value) {
      assert.equal(key, profileStorageKey);
      this.raw = value;
    },
  };
}

test('names are normalized before validation; empty and long names are rejected', () => {
  assert.equal(normalizePlayerName('  Антон   Галич  '), 'Антон Галич');
  assert.ok(validatePlayerName(' \n '));
  assert.ok(validatePlayerName('Я'.repeat(25)));
  assert.equal(validatePlayerName('Я'.repeat(24)), null);
  assert.equal(validatePlayerName('😀'.repeat(24)), null);
});

test('existing normalized names select the same profile and retain its id', () => {
  const initial = readProfileSession(() => memoryStorage());
  const first = enterProfile(initial, '  Антон  ', () => 'player-1');
  const second = enterProfile(first.session, 'АНТОН', () => {
    throw new Error('Must not create a second profile');
  });
  assert.equal(second.error, null);
  assert.deepEqual(second.session.profiles, [{ id: 'player-1', name: 'Антон' }]);
  assert.equal(second.session.activeProfileId, 'player-1');
  assert.equal(initial.profiles.length, 0);
});

test('profile selection and active player survive a storage round trip', () => {
  const storage = memoryStorage();
  let session = enterProfile(
    readProfileSession(() => storage),
    'Аня',
    () => 'one',
  ).session;
  session = enterProfile(session, 'Мила', () => 'two').session;
  session = chooseProfile(session, 'one');
  assert.equal(chooseProfile(session, 'missing'), session);
  saveProfileSession(session, () => storage);
  assert.deepEqual(
    readProfileSession(() => storage),
    session,
  );
});

test('corrupt, duplicate and foreign-version storage is preserved and allows session-only play', () => {
  const invalidValues = [
    '{broken',
    'null',
    '{"version":2,"profiles":[]}',
    JSON.stringify({
      version: 1,
      profiles: [
        { id: 'one', name: 'Аня' },
        { id: 'two', name: 'аня' },
      ],
    }),
    JSON.stringify({
      version: 1,
      profiles: [
        { id: 'one', name: 'Аня' },
        { id: 'one', name: 'Мила' },
      ],
    }),
  ];
  for (const raw of invalidValues) {
    const storage = memoryStorage(raw);
    const loaded = readProfileSession(() => storage);
    assert.equal(loaded.storageStatus, 'invalid');
    const entered = enterProfile(loaded, 'Соня', () => 'session-only').session;
    saveProfileSession(entered, () => storage);
    assert.equal(storage.raw, raw);
    assert.equal(entered.profiles[0].name, 'Соня');
  }
});

test('denied access and quota errors keep the current in-memory player usable', () => {
  const denied = () => {
    throw new Error('SecurityError');
  };
  assert.equal(readProfileSession(denied).storageStatus, 'unavailable');
  const ready = enterProfile(
    readProfileSession(() => memoryStorage()),
    'Аня',
    () => 'one',
  ).session;
  const failed = saveProfileSession(ready, () => ({
    setItem() {
      throw new Error('QuotaExceededError');
    },
  }));
  assert.equal(failed.storageStatus, 'unavailable');
  assert.equal(failed.activeProfileId, 'one');
  assert.deepEqual(failed.profiles, ready.profiles);
});
