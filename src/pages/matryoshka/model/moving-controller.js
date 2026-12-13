import { movingBoardInsetPx } from './constants.js';
import { motionOffset } from './motion.js';

export function initializeMotion(root, task, elapsed) {
  const board = root.querySelector('[data-moving-board]');
  const view = root.ownerDocument.defaultView;
  const entries = task.dolls.map((doll) => {
    const button = root.querySelector(`[data-choice="${doll.id}"]`);
    return { doll, button, home: button.parentElement, width: 0, height: 0, settled: false };
  });
  let boardWidth = 0;
  let boardHeight = 0;
  let frame = null;
  let resizeFrame = null;
  let running = false;

  function draw() {
    const time = elapsed();
    for (const { doll, button, width, height, settled } of entries) {
      if (settled) continue;
      const x = movingBoardInsetPx + motionOffset(doll.motion.x, time, boardWidth, width);
      const y = movingBoardInsetPx + motionOffset(doll.motion.y, time, boardHeight, height);
      button.style.transform = `translate(${x}px, ${y}px)`;
    }
  }
  function measure() {
    boardWidth = board.clientWidth - 2 * movingBoardInsetPx;
    boardHeight = board.clientHeight - 2 * movingBoardInsetPx;
    for (const entry of entries) {
      if (entry.settled) continue;
      entry.width = entry.button.offsetWidth;
      entry.height = entry.button.offsetHeight;
    }
    draw();
  }
  function animate() {
    frame = null;
    if (!running) return;
    draw();
    frame = view.requestAnimationFrame(animate);
  }
  // Defer geometry work; never change observed element sizes in the observer callback.
  const observer = new view.ResizeObserver(() => {
    if (resizeFrame !== null) return;
    resizeFrame = view.requestAnimationFrame(() => {
      resizeFrame = null;
      measure();
    });
  });
  observer.observe(board);
  for (const entry of entries) observer.observe(entry.button);
  measure();
  return {
    settle(id, correct) {
      const index = entries.findIndex((item) => item.doll.id === id);
      const entry = entries[index];
      if (!entry || entry.settled) return;
      entry.settled = true;
      const focused = root.ownerDocument.activeElement === entry.button;
      entry.button.style.removeProperty('transform');
      entry.button.tabIndex = -1;
      root
        .querySelector(correct ? '[data-caught-correct]' : '[data-caught-wrong]')
        .append(entry.button);
      if (focused) {
        const next =
          entries.find((item, position) => position > index && !item.settled) ??
          entries.find((item) => !item.settled);
        next?.button.focus({ preventScroll: true });
      }
    },
    start() {
      if (running) return;
      running = true;
      measure();
      frame = view.requestAnimationFrame(animate);
    },
    stop() {
      running = false;
      if (frame !== null) view.cancelAnimationFrame(frame);
      frame = null;
      draw();
    },
    destroy() {
      this.stop();
      observer.disconnect();
      if (resizeFrame !== null) view.cancelAnimationFrame(resizeFrame);
      // Restore the static JSX structure before React reuses it (including StrictMode).
      for (const entry of entries) {
        entry.home.append(entry.button);
        entry.button.removeAttribute('tabindex');
        entry.button.style.removeProperty('transform');
      }
    },
  };
}
