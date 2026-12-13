import { createActiveClock, formatActiveTime } from './active-clock.js';
import {
  millisecondsPerSecond,
  selectionStatus,
  timerRefreshMs,
  urgentTimeMs,
} from './constants.js';
import { initializeMotion } from './moving-controller.js';
import {
  createSelectionState,
  expireSelection,
  matchesSelection,
  selectDoll,
  selectionError,
  selectionResult,
} from './selection.js';

export function initializeSelection(root, task, onComplete, onScarfPreview) {
  const status = root.querySelector('[data-selection-status]');
  const progress = root.querySelector('[data-selection-progress]');
  const errors = root.querySelector('[data-selection-errors]');
  const time = root.querySelector('[data-selection-time]');
  const buttons = [...root.querySelectorAll('[data-choice]')];
  const controller = new AbortController();
  const view = root.ownerDocument.defaultView;
  const clock = createActiveClock(task.level.seconds * millisecondsPerSecond, () =>
    view.performance.now(),
  );
  let state = createSelectionState();
  let paused = true;
  let interval = null;
  let notified = false;
  const motion = task.level.travel ? initializeMotion(root, task, () => clock.elapsed()) : null;

  function render() {
    progress.textContent = `${state.found} из ${task.level.required}`;
    errors.textContent = String(state.errors);
    const remaining = clock.remaining();
    time.textContent = formatActiveTime(remaining);
    time.dataset.urgent = String(remaining <= urgentTimeMs);
    for (const button of buttons) {
      const answered = state.answered.includes(button.dataset.choice);
      button.setAttribute(
        'aria-disabled',
        String(answered || state.status !== selectionStatus.playing),
      );
      if (answered) {
        const doll = task.dolls.find((item) => item.id === button.dataset.choice);
        const correct = matchesSelection(doll, task);
        button.dataset.answer = correct ? 'correct' : 'wrong';
        button.querySelector('[data-choice-mark]').textContent = correct
          ? '✓ Найдена'
          : '× Не подходит';
      }
    }
  }
  function stopTimer() {
    if (interval !== null) view.clearInterval(interval);
    interval = null;
  }
  function finish() {
    clock.pause();
    motion?.stop();
    stopTimer();
    render();
    if (!notified && !paused) {
      notified = true;
      onComplete(selectionResult(state, task, clock.elapsed()));
    }
  }
  function tick() {
    if (paused) return;
    if (clock.remaining() <= 0) {
      state = expireSelection(state);
      finish();
    } else render();
  }
  for (const button of buttons) {
    if (onScarfPreview) {
      button.addEventListener(
        'mouseenter',
        () => {
          if (paused || notified) return;
          const doll = task.dolls.find((item) => item.id === button.dataset.choice);
          onScarfPreview(doll?.pattern ?? null);
        },
        { signal: controller.signal },
      );
      button.addEventListener('mouseleave', () => onScarfPreview(null), {
        signal: controller.signal,
      });
    }
    button.addEventListener(
      'click',
      () => {
        if (paused || notified) return;
        // Check the actual deadline before accepting an answer, not just the last timer tick.
        if (clock.remaining() <= 0) {
          tick();
          return;
        }
        const answer = selectDoll(state, task, button.dataset.choice);
        if (answer.correct === null) return;
        state = answer.state;
        motion?.settle(button.dataset.choice, answer.correct);
        const doll = task.dolls.find((item) => item.id === button.dataset.choice);
        status.textContent = answer.correct ? `${doll.name} подходит!` : selectionError(doll, task);
        status.dataset.kind = answer.correct ? 'success' : 'error';
        render();
        if (state.status === selectionStatus.won) finish();
      },
      { signal: controller.signal },
    );
    button.addEventListener(
      'keydown',
      (event) => {
        if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
      },
      { signal: controller.signal },
    );
  }
  render();
  return {
    setPaused(value) {
      if (value) {
        clock.pause();
        motion?.stop();
        paused = true;
        onScarfPreview?.(null);
        stopTimer();
        if (clock.remaining() <= 0) state = expireSelection(state);
      } else {
        paused = false;
        if (state.status !== selectionStatus.playing || clock.remaining() <= 0) {
          state = expireSelection(state);
          finish();
          return;
        }
        clock.resume();
        motion?.start();
        if (interval === null) interval = view.setInterval(tick, timerRefreshMs);
      }
      root.inert = paused;
      root.classList.toggle('matryoshka-paused', paused);
      render();
    },
    destroy() {
      controller.abort();
      clock.pause();
      stopTimer();
      motion?.destroy();
      for (const button of buttons) {
        delete button.dataset.answer;
        button.querySelector('[data-choice-mark]').textContent = '';
      }
      root.inert = false;
      root.classList.remove('matryoshka-paused');
    },
  };
}
