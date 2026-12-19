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
  const confirm = root.querySelector('[data-selection-confirm]');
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
  let selected = buttons[0];

  function available(button) {
    return !state.answered.includes(button.dataset.choice);
  }

  function focusChoice(button) {
    if (!button || !available(button)) return;
    selected = button;
    button.focus({ preventScroll: true });
    render();
  }

  function nextChoice(button, direction = 1) {
    const remaining = buttons.filter(available);
    if (remaining.length === 0) return undefined;
    const index = remaining.indexOf(button);
    if (index < 0) {
      const position = buttons.indexOf(button);
      return buttons.slice(position + 1).find(available) ?? remaining[0];
    }
    return remaining[(index + direction + remaining.length) % remaining.length];
  }

  function render() {
    progress.textContent = `${state.found} из ${task.level.required}`;
    errors.textContent = String(state.errors);
    const remaining = clock.remaining();
    time.textContent = formatActiveTime(remaining);
    time.dataset.urgent = String(remaining <= urgentTimeMs);
    for (const button of buttons) {
      const answered = state.answered.includes(button.dataset.choice);
      if (!motion) {
        button.tabIndex = answered ? -1 : 0;
        if (button === selected && !answered) button.dataset.selected = '';
        else delete button.dataset.selected;
      }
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
    if (confirm) confirm.disabled = paused || !selected || !available(selected);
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
  function answer(button) {
    if (paused || notified || !button) return;
    // Check the actual deadline before accepting an answer, not just the last timer tick.
    if (clock.remaining() <= 0) {
      tick();
      return;
    }
    const result = selectDoll(state, task, button.dataset.choice);
    if (result.correct === null) return;
    state = result.state;
    motion?.settle(button.dataset.choice, result.correct);
    const doll = task.dolls.find((item) => item.id === button.dataset.choice);
    status.textContent = result.correct ? `${doll.name} подходит!` : selectionError(doll, task);
    status.dataset.kind = result.correct ? 'success' : 'error';
    if (!motion) {
      selected = nextChoice(button);
      if (state.status === selectionStatus.playing) focusChoice(selected);
    }
    render();
    if (state.status === selectionStatus.won) finish();
  }

  confirm?.addEventListener('click', () => answer(selected), { signal: controller.signal });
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
    if (motion) {
      // Moving figures are caught by a mouse entering the figure; touch is a fallback.
      button.addEventListener(
        'pointerenter',
        (event) => {
          if (event.pointerType === 'mouse') answer(button);
        },
        { signal: controller.signal },
      );
      button.addEventListener('click', () => answer(button), { signal: controller.signal });
    } else {
      button.addEventListener(
        'focus',
        () => {
          if (available(button)) {
            selected = button;
            render();
          }
        },
        { signal: controller.signal },
      );
      button.addEventListener('click', () => focusChoice(button), { signal: controller.signal });
    }
    button.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          if (!event.repeat) answer(button);
        }
        if (
          !motion &&
          (event.key === 'Tab' ||
            ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key))
        ) {
          event.preventDefault();
          const reverse = event.shiftKey || event.key === 'ArrowLeft' || event.key === 'ArrowUp';
          focusChoice(nextChoice(button, reverse ? -1 : 1));
        }
        if (!motion && event.key === 'Escape') {
          event.preventDefault();
          confirm?.focus();
        }
      },
      { signal: controller.signal },
    );
  }
  render();
  return {
    setPaused(value) {
      const wasPaused = paused;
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
      if (wasPaused && !paused && !motion) focusChoice(selected);
    },
    destroy() {
      controller.abort();
      clock.pause();
      stopTimer();
      motion?.destroy();
      for (const button of buttons) {
        delete button.dataset.answer;
        delete button.dataset.selected;
        button.removeAttribute('tabindex');
        button.querySelector('[data-choice-mark]').textContent = '';
      }
      root.inert = false;
      root.classList.remove('matryoshka-paused');
    },
  };
}
