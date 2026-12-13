import type { SelectionResult, SelectionTask } from './selection.js';
export function initializeSelection(
  root: HTMLElement,
  task: SelectionTask,
  onComplete: (result: SelectionResult) => void,
): { setPaused(value: boolean): void; destroy(): void };
