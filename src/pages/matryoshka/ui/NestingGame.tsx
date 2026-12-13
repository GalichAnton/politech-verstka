import { type CSSProperties, useEffect, useRef } from 'react';

import { selectionColors, selectionPatterns } from '../model/constants.js';
import { nestingSizeLabels } from '../model/exercise-config.js';
import type { NestingResult, NestingTask } from '../model/nesting.js';
import type { NestingController } from '../model/nesting-controller.js';
import { initializeNesting } from '../model/nesting-controller.js';
import { DollPicture } from './DollPicture';

export function NestingGame({
  task,
  paused,
  onComplete,
}: {
  task: NestingTask;
  paused: boolean;
  onComplete: (result: NestingResult) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<NestingController | null>(null);
  const pausedRef = useRef(paused);
  useEffect(() => {
    if (!rootRef.current) return;
    const controller = initializeNesting(rootRef.current, { task, onComplete });
    controllerRef.current = controller;
    controller.setPaused(pausedRef.current);
    return () => {
      controller.destroy();
      controllerRef.current = null;
    };
  }, [task, onComplete]);
  useEffect(() => {
    pausedRef.current = paused;
    controllerRef.current?.setPaused(paused);
  }, [paused]);

  return (
    <div className="matryoshka-game matryoshka-nesting-task" ref={rootRef}>
      <div className="matryoshka-nesting-hud">
        <p className="matryoshka-eyebrow">
          Собери матрёшку · {task.level.id} · {task.level.title}
        </p>
        <h3 id="matryoshka-instructions">{task.instruction}</h3>
        <div className="matryoshka-scoreboard">
          <p>
            Вложено <output data-progress>0 из {task.solution.length - 1}</output>
          </p>
          <p>
            Ошибки <output data-errors>0</output>
          </p>
          <p>
            Осталось{' '}
            <output className="matryoshka-selection-time" data-nesting-time>
              {task.level.seconds} с
            </output>
          </p>
        </div>
        <p
          className="matryoshka-status"
          role="status"
          aria-live="polite"
          aria-atomic="true"
          data-status
        >
          Сначала выбери маленькую подходящую матрёшку.
        </p>
      </div>
      <div
        className="matryoshka-board"
        data-board
        role="group"
        aria-label="Поле для вложения матрёшек"
        aria-describedby="matryoshka-instructions"
      >
        {task.dolls.map((doll) => {
          const color = selectionColors.find((value) => value.id === doll.color)!;
          const pattern = selectionPatterns.find((value) => value.id === doll.pattern)!;
          const label = nestingSizeLabels[doll.size];
          const description = `${label} матрёшка, ${doll.name}, ${color.label.toLocaleLowerCase('ru')} сарафан, платочек ${pattern.label.toLocaleLowerCase('ru')}`;
          return (
            <button
              key={doll.id}
              className="matryoshka-piece"
              type="button"
              data-doll={doll.id}
              data-size={doll.size}
              data-description={description}
              aria-label={description}
              aria-pressed="false"
              style={{ '--doll-color': color.value } as CSSProperties}
            >
              <DollPicture pattern={doll.pattern} />
              <span className="matryoshka-piece-name">{doll.name}</span>
              <span className="matryoshka-piece-size">{label}</span>
              <span className="matryoshka-piece-trait">{color.label}</span>
              <span className="matryoshka-piece-trait">{pattern.label}</span>
              <span className="matryoshka-piece-inside" data-inside />
            </button>
          );
        })}
      </div>
      <p className="matryoshka-contents">
        Внутри цепочки: <span data-contents>—</span>
      </p>
      <p className="matryoshka-help">
        Перетащи фигуру или нажми сначала на переносимую, затем на принимающую. С клавиатуры: Tab —
        выбрать, Enter или пробел — нажать, Escape — отменить. Во время анимации время остановлено.
      </p>
    </div>
  );
}
