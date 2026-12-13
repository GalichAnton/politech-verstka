import assert from 'node:assert/strict';
import test from 'node:test';

import { createActiveClock } from '../src/pages/matryoshka/model/active-clock.js';
import { motionOffset, motionPosition } from '../src/pages/matryoshka/model/motion.js';
import {
  createSelectionState,
  expireSelection,
  generateSelectionTask,
  matchesSelection,
  selectDoll,
  selectionLevels,
  selectionResult,
} from '../src/pages/matryoshka/model/selection.js';

test('1800 generated tasks have exact counts, unique names and complete solutions', () => {
  for (const id of Object.keys(selectionLevels)) {
    let previous;
    for (let index = 0; index < 300; index += 1) {
      const task = generateSelectionTask(id, previous);
      assert.equal(task.dolls.length, task.level.total);
      assert.equal(new Set(task.dolls.map((doll) => doll.name)).size, task.level.total);
      assert.equal(new Set(task.dolls.map((doll) => doll.id)).size, task.level.total);
      assert.equal(
        task.dolls.filter((doll) => matchesSelection(doll, task)).length,
        task.level.required,
      );
      assert.notEqual(task.signature, previous);
      if (id === '1.3') {
        assert.ok(
          task.dolls.some(
            (doll) =>
              doll.color === task.condition.color && !doll.name.startsWith(task.condition.letter),
          ),
        );
        assert.ok(
          task.dolls.some(
            (doll) =>
              doll.color !== task.condition.color && doll.name.startsWith(task.condition.letter),
          ),
        );
      }
      if (id === '2.3') {
        assert.ok(
          task.dolls.some(
            (doll) =>
              doll.color === task.condition.color && doll.pattern !== task.condition.pattern,
          ),
        );
        assert.ok(
          task.dolls.some(
            (doll) =>
              doll.color !== task.condition.color && doll.pattern === task.condition.pattern,
          ),
        );
      }
      for (const doll of task.dolls) {
        if (task.level.travel) {
          for (const axis of [doll.motion.x, doll.motion.y]) {
            assert.ok(axis.position >= 0 && axis.position <= 1);
            assert.ok([-1, 1].includes(axis.direction));
            assert.ok(axis.seconds >= task.level.travel[0] && axis.seconds <= task.level.travel[1]);
          }
        } else assert.equal(doll.motion, undefined);
      }
      previous = task.signature;
    }
  }
});

test('motion reflects at both edges and takes the configured time for one full traversal', () => {
  const motion = { position: 0, direction: 1, seconds: 8 };
  assert.equal(motionPosition(motion, 0), 0);
  assert.equal(motionPosition(motion, 4000), 0.5);
  assert.equal(motionPosition(motion, 8000), 1);
  assert.equal(motionPosition(motion, 12000), 0.5);
  assert.equal(motionPosition(motion, 16000), 0);
  assert.equal(motionPosition({ ...motion, position: 0.25, direction: -1 }, 4000), 0.25);
  assert.equal(motionPosition(motion, 32004000), 0.5);
});

test('motion offsets stay inside resized field bounds, including late frames and both directions', () => {
  for (const direction of [-1, 1]) {
    for (const width of [190, 280, 600]) {
      const motion = { position: 0.37, direction, seconds: 4.2 };
      for (const elapsed of [0, 17, 2250, 11200, 65000, 1000000]) {
        const offset = motionOffset(motion, elapsed, width, 118);
        assert.ok(offset >= 0 && offset <= width - 118);
      }
    }
  }
  assert.equal(motionOffset({ position: 1, direction: 1, seconds: 5 }, 1000, 100, 118), 0);
});

test('movement uses active time, preserving its position across pauses and resizes', () => {
  let now = 0;
  const clock = createActiveClock(65000, () => now);
  const motion = { position: 0.2, direction: 1, seconds: 5 };
  clock.resume();
  now = 1000;
  clock.pause();
  const before = motionOffset(motion, clock.elapsed(), 300, 118);
  now = 90000;
  assert.equal(motionOffset(motion, clock.elapsed(), 300, 118), before);
  assert.equal(motionOffset(motion, clock.elapsed(), 482, 118), before * 2);
  clock.resume();
  assert.equal(motionOffset(motion, clock.elapsed(), 300, 118), before);
  now += 1000;
  assert.notEqual(motionOffset(motion, clock.elapsed(), 300, 118), before);
});
test('a constant random source terminates and still avoids an immediate repeat', () => {
  for (const id of Object.keys(selectionLevels)) {
    const first = generateSelectionTask(id, null, () => 0);
    const second = generateSelectionTask(id, first.signature, () => 0);
    assert.notEqual(first.signature, second.signature);
    assert.equal(
      second.dolls.filter((doll) => matchesSelection(doll, second)).length,
      second.level.required,
    );
    if (first.level.travel) {
      const positions = first.dolls.map(
        ({ motion }) => `${motion.x.position},${motion.y.position}`,
      );
      assert.equal(new Set(positions).size, first.level.total);
    }
  }
});
test('one figure can be answered only once; mistakes do not mutate the previous state', () => {
  const task = generateSelectionTask('1.3');
  const wrong = task.dolls.find((doll) => !matchesSelection(doll, task));
  const initial = Object.freeze({ ...createSelectionState(), answered: Object.freeze([]) });
  const first = selectDoll(initial, task, wrong.id);
  assert.equal(first.correct, false);
  assert.equal(first.state.errors, 1);
  assert.equal(first.state.found, 0);
  assert.equal(initial.errors, 0);
  assert.equal(selectDoll(first.state, task, wrong.id).state, first.state);
  assert.equal(selectDoll(first.state, task, 'missing').state, first.state);
});
test('all correct answers win; completed or expired tasks ignore subsequent answers', () => {
  const task = generateSelectionTask('1.1');
  let state = createSelectionState();
  const correct = task.dolls.filter((doll) => matchesSelection(doll, task));
  const wrong = task.dolls.find((doll) => !matchesSelection(doll, task));
  state = selectDoll(state, task, wrong.id).state;
  for (const doll of correct) state = selectDoll(state, task, doll.id).state;
  assert.equal(state.status, 'won');
  assert.equal(selectionResult(state, task, 2500).score, 90);
  assert.equal(selectDoll(state, task, correct[0].id).state, state);
  assert.equal(expireSelection(state), state);
  const expired = expireSelection(createSelectionState());
  assert.equal(selectionResult(expired, task, 40000).score, 0);
  assert.equal(selectDoll(expired, task, correct[0].id).state, expired);
  assert.equal(selectionResult({ ...state, errors: 12 }, task, 2000).score, 0);
});
test('active time excludes repeated pauses and cannot run beyond the deadline', () => {
  let now = 0;
  const clock = createActiveClock(40000, () => now);
  assert.equal(clock.remaining(), 40000);
  clock.resume();
  now = 5000;
  clock.pause();
  clock.pause();
  now = 95000;
  assert.equal(clock.remaining(), 35000);
  clock.resume();
  clock.resume();
  now = 129999;
  assert.equal(clock.remaining(), 1);
  now += 1;
  assert.equal(clock.remaining(), 0);
  clock.pause();
  now += 10000;
  clock.resume();
  assert.equal(clock.elapsed(), 40000);
});
