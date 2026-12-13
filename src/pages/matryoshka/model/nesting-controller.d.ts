import type { NestingResult, NestingTask } from './nesting.js';

export type NestingController = { setPaused(value: boolean): void; destroy(): void };
export function initializeNesting(
  root: HTMLElement,
  options: {
    task: NestingTask;
    onComplete: (result: NestingResult) => void;
  },
): NestingController;
