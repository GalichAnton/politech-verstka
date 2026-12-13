import { trackEndInsetPx } from './constants.js';
import { motionOffset } from './motion.js';

export function initializeMotion(root, task, elapsed) {
  const view = root.ownerDocument.defaultView;
  const entries = task.dolls.map((doll) => {
    const button = root.querySelector(`[data-choice="${doll.id}"]`);
    return { doll, button, home: button.parentElement, width: 0, dollWidth: 0, settled: false };
  });
  let frame = null;
  let resizeFrame = null;
  let running = false;

  function draw() {
    const time = elapsed();
    for (const entry of entries) {
      if (entry.settled) continue;
      const offset = motionOffset(entry.doll.motion, time, entry.width, entry.dollWidth);
      entry.button.style.transform = `translateX(${offset}px)`;
    }
  }
  function measure() {
    for (const entry of entries) {
      if (entry.settled) continue;
      entry.width = Math.max(0, entry.home.clientWidth - trackEndInsetPx);
      entry.dollWidth = entry.button.offsetWidth;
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
  for (const entry of entries) {
    observer.observe(entry.home);
    observer.observe(entry.button);
  }
  measure();
  return {
    settle(id, correct) {
      const entry = entries.find((item) => item.doll.id === id);
      if (!entry || entry.settled) return;
      entry.settled = true;
      const focused = root.ownerDocument.activeElement === entry.button;
      entry.button.style.removeProperty('transform');
      entry.home.hidden = true;
      root
        .querySelector(correct ? '[data-caught-correct]' : '[data-caught-wrong]')
        .append(entry.button);
      if (focused) entry.button.focus({ preventScroll: true });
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
        entry.home.hidden = false;
        entry.button.style.removeProperty('transform');
      }
    },
  };
}
