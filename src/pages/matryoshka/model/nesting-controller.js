import {
  createActiveClock,
  formatActiveTime,
  millisecondsPerSecond,
  timerRefreshMs,
  urgentTimeMs,
} from './active-clock.js';
import {
  attemptNesting,
  createNestingState,
  expireNesting,
  nestingResult,
  nestingSizeLabels,
} from './nesting.js';

const dragThresholdPx = 6;
const nestingAnimationMs = 500;
const compactBoardBreakpointPx = 520;
const boardPaddingPx = 8;
const maxBoardColumns = 3;
const compactLayout = { minColumnWidth: 156, rowHeight: 320 };
const regularLayout = { minColumnWidth: 174, rowHeight: 360 };

export function initializeNesting(root, { task, onComplete }) {
  const board = root.querySelector('[data-board]');
  board.style.setProperty('--matryoshka-insert-duration', `${nestingAnimationMs}ms`);
  const status = root.querySelector('[data-status]');
  const progress = root.querySelector('[data-progress]');
  const errors = root.querySelector('[data-errors]');
  const contents = root.querySelector('[data-contents]');
  const time = root.querySelector('[data-nesting-time]');
  const pieces = task.dolls.map((doll) => ({
    ...doll,
    label: nestingSizeLabels[doll.size],
    element: root.querySelector(`[data-doll="${doll.id}"]`),
  }));
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const view = root.ownerDocument.defaultView;
  const clock = createActiveClock(task.level.seconds * millisecondsPerSecond, () =>
    view.performance.now(),
  );
  let interval = null;
  let state = createNestingState(task);
  let selectedId = null;
  let drag = null;
  let animationTimer = null;
  let layoutFrame = null;
  let observedWidth = null;
  let suppressPointerClick = false;
  let paused = true;
  let completionNotified = false;

  function stopTimer() {
    if (interval !== null) view.clearInterval(interval);
    interval = null;
  }

  function renderTime() {
    const remaining = clock.remaining();
    time.textContent = formatActiveTime(remaining);
    time.dataset.urgent = String(remaining <= urgentTimeMs);
  }

  function notifyCompletion() {
    if (!state.complete && !state.expired) return;
    clock.pause();
    stopTimer();
    if (!paused && !completionNotified) {
      completionNotified = true;
      onComplete(nestingResult(state, task, clock.elapsed()));
    }
  }

  function tick() {
    if (paused || animationTimer !== null) return;
    renderTime();
    if (clock.remaining() <= 0) {
      state = expireNesting(state);
      cancelInteraction(null);
      render();
      announce('Время вышло. Попробуй новое задание.');
      notifyCompletion();
    }
  }

  function resumeClock() {
    if (paused || animationTimer !== null || state.complete || state.expired) return;
    clock.resume();
    if (interval === null) interval = view.setInterval(tick, timerRefreshMs);
  }

  function announce(message, kind = 'neutral') {
    status.textContent = message;
    status.dataset.kind = kind;
  }

  function highlightTarget(sourceId, hoveredId = null) {
    const activeId = state.chain.at(-1);
    const nextId = task.solution[state.chain.length];
    for (const piece of pieces) {
      const isTarget =
        !state.complete && !state.expired && sourceId === activeId && piece.id === nextId;
      piece.element.classList.toggle('matryoshka-piece-target', isTarget);
      piece.element.classList.toggle('matryoshka-piece-over', isTarget && piece.id === hoveredId);
    }
  }

  function select(id) {
    selectedId = id;
    for (const piece of pieces) {
      piece.element.setAttribute('aria-pressed', String(piece.id === selectedId));
    }
    highlightTarget(id);
  }

  function render() {
    const outerId = state.chain.at(-1);
    for (const piece of pieces) {
      const absorbed = state.chain.includes(piece.id) && piece.id !== outerId;
      piece.element.hidden = absorbed;
      piece.element.setAttribute('aria-disabled', String(state.complete || state.expired));
      const count = piece.id === outerId ? state.chain.length - 1 : 0;
      piece.element.querySelector('[data-inside]').textContent = count ? `Внутри: ${count}` : '';
      piece.element.setAttribute(
        'aria-label',
        `${piece.element.dataset.description}${count ? `. Внутри: ${count}` : ''}`,
      );
      piece.element.classList.remove('matryoshka-piece-inserting', 'matryoshka-piece-opening');
    }
    progress.textContent = `${state.chain.length - 1} из ${task.solution.length - 1}`;
    errors.textContent = String(state.errors);
    contents.textContent = state.chain
      .map((id) => pieces.find((piece) => piece.id === id).name)
      .join(' → ');
    renderTime();
    root.classList.toggle('matryoshka-complete', state.complete);
    select(null);
  }

  function stopDrag() {
    if (!drag) return;
    const current = drag;
    drag = null;
    current.piece.element.style.removeProperty('--drag-x');
    current.piece.element.style.removeProperty('--drag-y');
    current.piece.element.classList.remove('matryoshka-piece-dragging');
    if (current.piece.element.hasPointerCapture(current.id)) {
      current.piece.element.releasePointerCapture(current.id);
    }
  }

  function cancelInteraction(message = 'Перенос отменён. Попробуй ещё раз.') {
    if (drag?.moved) suppressPointerClick = true;
    stopDrag();
    select(null);
    if (message) announce(message);
  }

  function layout() {
    if (drag) cancelInteraction('Размер поля изменился. Выбери матрёшку заново.');
    const width = board.clientWidth;
    const { minColumnWidth, rowHeight } =
      width < compactBoardBreakpointPx ? compactLayout : regularLayout;
    const columns = Math.max(1, Math.min(maxBoardColumns, Math.floor(width / minColumnWidth)));
    board.dataset.layout = 'grid';
    board.style.height = `${Math.ceil(pieces.length / columns) * rowHeight + 2 * boardPaddingPx}px`;
    pieces.forEach((piece, index) => {
      piece.element.style.left = `${((index % columns) + 0.5) * (100 / columns)}%`;
      piece.element.style.top = `${(Math.floor(index / columns) + 0.5) * rowHeight + boardPaddingPx}px`;
    });
  }

  function finishAnimation(target) {
    animationTimer = null;
    render();
    announce(
      state.complete
        ? 'Три подходящие матрёшки собраны в одну!'
        : 'Маленькая внутри средней. Теперь вложи собранную среднюю в большую.',
      'success',
    );
    if (!paused) target.element.focus({ preventScroll: true });
    notifyCompletion();
    resumeClock();
  }

  function attempt(sourceId, targetId, startX = 0, startY = 0) {
    if (paused || animationTimer !== null || state.complete || state.expired) return;
    tick();
    if (state.expired) return;
    const result = attemptNesting(state, sourceId, targetId, task);
    if (result.kind === 'ignored') {
      select(null);
      return;
    }
    state = result.state;
    select(null);
    errors.textContent = String(state.errors);
    if (result.kind === 'error') {
      announce(result.message, 'error');
      return;
    }
    clock.pause();
    stopTimer();
    renderTime();
    const source = pieces.find((piece) => piece.id === sourceId);
    const target = pieces.find((piece) => piece.id === targetId);
    const sourceRect = source.element.getBoundingClientRect();
    const targetRect = target.element.getBoundingClientRect();
    source.element.style.setProperty('--insert-start-x', `${startX}px`);
    source.element.style.setProperty('--insert-start-y', `${startY}px`);
    source.element.style.setProperty(
      '--insert-x',
      `${targetRect.x - sourceRect.x + (targetRect.width - sourceRect.width) / 2}px`,
    );
    source.element.style.setProperty(
      '--insert-y',
      `${targetRect.y - sourceRect.y + (targetRect.height - sourceRect.height) / 2}px`,
    );
    source.element.classList.add('matryoshka-piece-inserting');
    target.element.classList.add('matryoshka-piece-opening');
    announce('Открываем матрёшку…');
    animationTimer = view.setTimeout(() => finishAnimation(target), nestingAnimationMs);
  }

  function activate(piece) {
    if (
      paused ||
      state.complete ||
      state.expired ||
      animationTimer !== null ||
      drag ||
      piece.element.hidden
    )
      return;
    tick();
    if (state.expired) return;
    if (selectedId === null) {
      select(piece.id);
      announce(`Выбрана ${piece.label.toLowerCase()} матрёшка. Теперь выбери принимающую.`);
    } else if (selectedId === piece.id) {
      select(null);
      announce('Выбор отменён.');
    } else {
      attempt(selectedId, piece.id);
    }
  }

  function targetAt(clientX, clientY, sourceId) {
    const boardRect = board.getBoundingClientRect();
    if (
      clientX < boardRect.left ||
      clientX > boardRect.right ||
      clientY < boardRect.top ||
      clientY > boardRect.bottom
    )
      return null;
    return pieces.find((piece) => {
      if (piece.id === sourceId || piece.element.hidden) return false;
      const rect = piece.element.getBoundingClientRect();
      return (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      );
    });
  }

  function startDrag(event, piece) {
    if (
      paused ||
      drag ||
      state.complete ||
      state.expired ||
      animationTimer !== null ||
      !event.isPrimary ||
      event.button !== 0
    )
      return;
    suppressPointerClick = false;
    piece.element.focus({ preventScroll: true });
    drag = { id: event.pointerId, piece, x: event.clientX, y: event.clientY, moved: false };
    piece.element.setPointerCapture(event.pointerId);
  }

  function moveDrag(event) {
    if (event.pointerId !== drag?.id) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < dragThresholdPx) return;
    drag.moved = true;
    select(drag.piece.id);
    drag.piece.element.classList.add('matryoshka-piece-dragging');
    drag.piece.element.style.setProperty('--drag-x', `${dx}px`);
    drag.piece.element.style.setProperty('--drag-y', `${dy}px`);
    highlightTarget(drag.piece.id, targetAt(event.clientX, event.clientY, drag.piece.id)?.id);
  }

  function endDrag(event) {
    if (event.pointerId !== drag?.id) return;
    // Also detect a final movement when the browser coalesces pointermove events.
    moveDrag(event);
    const { piece, moved, x, y } = drag;
    const target = moved ? targetAt(event.clientX, event.clientY, piece.id) : null;
    stopDrag();
    if (!moved) return; // The following native click handles two-step selection.
    suppressPointerClick = true; // A drag must not also become a selection click.
    if (target) attempt(piece.id, target.id, event.clientX - x, event.clientY - y);
    else cancelInteraction('Матрёшка вернулась на место. Перенеси её на другую матрёшку.');
  }

  for (const piece of pieces) {
    piece.element.addEventListener('pointerdown', (event) => startDrag(event, piece), options);
    piece.element.addEventListener(
      'click',
      (event) => {
        if (suppressPointerClick && event.detail !== 0) return;
        activate(piece);
      },
      options,
    );
    piece.element.addEventListener(
      'keydown',
      (event) => {
        if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
      },
      options,
    );
  }
  board.addEventListener('pointermove', moveDrag, options);
  board.addEventListener('pointerup', endDrag, options);
  board.addEventListener(
    'pointercancel',
    (event) => {
      if (event.pointerId === drag?.id) cancelInteraction();
    },
    options,
  );
  board.addEventListener(
    'lostpointercapture',
    (event) => {
      if (event.pointerId === drag?.id) cancelInteraction();
    },
    options,
  );
  root.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && (drag || selectedId !== null)) {
        event.preventDefault();
        cancelInteraction('Выбор отменён.');
      }
    },
    options,
  );
  view.addEventListener(
    'blur',
    () => {
      if (drag || selectedId !== null) cancelInteraction('Выбери матрёшку заново.');
    },
    options,
  );
  // Changing the board height inside a ResizeObserver callback creates a resize loop.
  // Only width changes require a new layout; apply it outside the notification phase.
  const observer = new view.ResizeObserver((entries) => {
    const width = entries[0].contentRect.width;
    if (width === observedWidth) return;
    observedWidth = width;
    if (layoutFrame !== null) view.cancelAnimationFrame(layoutFrame);
    layoutFrame = view.requestAnimationFrame(() => {
      layoutFrame = null;
      layout();
    });
  });
  render();
  layout();
  announce(task.instruction);
  observer.observe(board);

  return {
    setPaused(value) {
      paused = value;
      if (paused) {
        clock.pause();
        stopTimer();
        cancelInteraction(null);
        if (animationTimer !== null) {
          view.clearTimeout(animationTimer);
          finishAnimation(pieces.find((piece) => piece.id === state.chain.at(-1)));
        }
      }
      root.inert = paused;
      root.classList.toggle('matryoshka-paused', paused);
      if (clock.remaining() <= 0) {
        state = expireNesting(state);
        render();
      }
      if (!paused) {
        notifyCompletion();
        resumeClock();
      }
    },
    destroy() {
      controller.abort();
      clock.pause();
      stopTimer();
      observer.disconnect();
      if (layoutFrame !== null) view.cancelAnimationFrame(layoutFrame);
      stopDrag();
      if (animationTimer !== null) view.clearTimeout(animationTimer);
      board.style.removeProperty('--matryoshka-insert-duration');
      root.inert = false;
      root.classList.remove('matryoshka-paused');
      for (const piece of pieces) {
        piece.element.classList.remove('matryoshka-piece-inserting', 'matryoshka-piece-opening');
      }
    },
  };
}
