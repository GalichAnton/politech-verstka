import assert from 'node:assert/strict';
import test from 'node:test';

import {
  attemptNesting,
  createNestingState,
  expireNesting,
  generateNestingTask,
  matchesNesting,
  nestingLevels,
  nestingResult,
  shuffleSlots,
} from '../src/pages/matryoshka/model/nesting.js';

test('only small → medium can start a chain; failed attempts preserve its contents', () => {
  for (const [source, target] of [
    ['small', 'large'],
    ['medium', 'large'],
    ['medium', 'small'],
    ['large', 'small'],
    ['large', 'medium'],
  ]) {
    const state = Object.freeze({ ...createNestingState(), chain: Object.freeze(['small']) });
    const result = attemptNesting(state, source, target);
    assert.equal(result.kind, 'error');
    assert.equal(result.state.errors, 1);
    assert.deepEqual(result.state.chain, ['small']);
    assert.equal(result.state.complete, false);
    assert.equal(state.errors, 0);
  }
});

test('900 nesting tasks always contain exactly three matching sizes and unique names', () => {
  for (const id of Object.keys(nestingLevels)) {
    let previous = null;
    for (let index = 0; index < 300; index += 1) {
      const task = generateNestingTask(id, previous);
      assert.equal(task.dolls.length, id === '3.1' ? 3 : 5);
      assert.equal(task.solution.length, 3);
      assert.equal(new Set(task.dolls.map((doll) => doll.name)).size, task.dolls.length);
      assert.equal(new Set(task.dolls.map((doll) => doll.id)).size, task.dolls.length);
      const matching = task.dolls.filter((doll) => matchesNesting(doll, task));
      assert.deepEqual(matching.map((doll) => doll.size).sort(), [1, 2, 3]);
      assert.deepEqual(
        task.solution.map((key) => task.dolls.find((doll) => doll.id === key).size),
        [1, 2, 3],
      );
      assert.notEqual(task.signature, previous);
      let state = createNestingState(task);
      state = attemptNesting(state, task.solution[0], task.solution[1], task).state;
      state = attemptNesting(state, task.solution[1], task.solution[2], task).state;
      assert.equal(state.complete, true);
      assert.equal(state.chain.length, 3);
      assert.equal(nestingResult(state, task, 2500).found, 2);
      previous = task.signature;
    }
  }
});

test('constant RNG still yields a different solvable nesting task without duplicate names', () => {
  for (const id of Object.keys(nestingLevels)) {
    const first = generateNestingTask(id, null, () => 0);
    const second = generateNestingTask(id, first.signature, () => 0);
    assert.notEqual(first.signature, second.signature);
    assert.equal(new Set(second.dolls.map((doll) => doll.name)).size, second.dolls.length);
    assert.equal(second.dolls.filter((doll) => matchesNesting(doll, second)).length, 3);
  }
});

test('wrong color or scarf rejects both source and target without changing the chain', () => {
  for (const id of ['3.2', '3.3']) {
    const task = generateNestingTask(id);
    const [small, medium] = task.solution;
    const initial = Object.freeze({ ...createNestingState(task), chain: Object.freeze([small]) });
    for (const wrong of task.dolls.filter((doll) => !matchesNesting(doll, task))) {
      for (const [source, target] of [
        [small, wrong.id],
        [wrong.id, medium],
      ]) {
        const attempt = attemptNesting(initial, source, target, task);
        assert.equal(attempt.kind, 'error');
        assert.match(attempt.message, id === '3.2' ? /цвета/ : /узором/);
        assert.deepEqual(attempt.state.chain, [small]);
        assert.equal(attempt.state.errors, 1);
        assert.equal(initial.errors, 0);
      }
    }
  }
});

test('only the active chain and the next matching size can produce progress', () => {
  const task = generateNestingTask('3.3');
  const [small, medium, large] = task.solution;
  for (const state of [
    createNestingState(task),
    attemptNesting(createNestingState(task), small, medium, task).state,
  ]) {
    for (const source of task.dolls) {
      for (const target of task.dolls) {
        const result = attemptNesting(state, source.id, target.id, task);
        const expected =
          source.id === state.chain.at(-1) && target.id === task.solution[state.chain.length];
        assert.equal(result.kind === 'accepted', expected);
      }
    }
  }
  assert.equal(attemptNesting(createNestingState(task), small, large, task).kind, 'error');
});

test('timeout retains partial progress, gives zero points and blocks further nesting', () => {
  const task = generateNestingTask('3.2');
  const [small, medium, large] = task.solution;
  const partial = attemptNesting(createNestingState(task), small, medium, task).state;
  const expired = expireNesting(partial);
  assert.equal(expireNesting(expired), expired);
  assert.equal(attemptNesting(expired, medium, large, task).state, expired);
  assert.deepEqual(nestingResult(expired, task, 75000), {
    levelId: '3.2',
    success: false,
    chain: [small, medium],
    found: 1,
    required: 2,
    errors: 0,
    score: 0,
    elapsedMs: 75000,
  });
  const won = attemptNesting(partial, medium, large, task).state;
  assert.equal(expireNesting(won), won);
  assert.equal(attemptNesting(won, medium, large, task).state, won);
  assert.equal(nestingResult({ ...won, errors: 2 }, task, 5000).score, 80);
  assert.equal(nestingResult({ ...won, errors: 15 }, task, 5000).score, 0);
});

test('two consecutive insertions preserve all identities and complete exactly once', () => {
  const first = attemptNesting(createNestingState(), 'small', 'medium');
  assert.equal(first.kind, 'accepted');
  assert.deepEqual(first.state.chain, ['small', 'medium']);
  assert.equal(first.state.complete, false);
  const wrong = attemptNesting(first.state, 'large', 'medium');
  assert.equal(wrong.kind, 'error');
  assert.deepEqual(wrong.state.chain, ['small', 'medium']);
  const last = attemptNesting(wrong.state, 'medium', 'large');
  assert.equal(last.kind, 'accepted');
  assert.deepEqual(last.state.chain, ['small', 'medium', 'large']);
  assert.equal(last.state.errors, 1);
  assert.equal(last.state.complete, true);
  assert.equal(attemptNesting(last.state, 'medium', 'large').state, last.state);
});

test('a consumed doll cannot be inserted or accepted again', () => {
  const state = attemptNesting(createNestingState(), 'small', 'medium').state;
  for (const [source, target] of [
    ['small', 'medium'],
    ['small', 'large'],
    ['medium', 'small'],
  ]) {
    const result = attemptNesting(state, source, target);
    assert.equal(result.kind, 'error');
    assert.deepEqual(result.state.chain, state.chain);
  }
});

test('background, self and unknown targets do not count as errors', () => {
  const state = createNestingState();
  for (const target of [null, undefined, 'background', 'small']) {
    const result = attemptNesting(state, 'small', target);
    assert.equal(result.kind, 'ignored');
    assert.equal(result.state, state);
  }
});

test('a new attempt starts clean and never repeats the previous slot order', () => {
  let previous = [];
  for (let index = 0; index < 100; index += 1) {
    const slots = shuffleSlots(previous);
    assert.deepEqual([...slots].sort(), [0, 1, 2]);
    assert.notDeepEqual(slots, previous);
    previous = slots;
  }
  assert.deepEqual(createNestingState(), { chain: ['small'], errors: 0, complete: false });
});
