import type { ScarfPattern, SelectionResult, SelectionTask } from './selection.js';
export function initializeSelection(
  root: HTMLElement,
  task: SelectionTask,
  onComplete: (result: SelectionResult) => void,
  onScarfPreview?: (pattern: ScarfPattern | null) => void,
): { setPaused(value: boolean): void; destroy(): void };
