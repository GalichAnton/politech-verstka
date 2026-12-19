import { type CSSProperties, useEffect, useRef, useState } from 'react';

import { selectionColors, selectionPatterns } from '../model/constants.js';
import type { ScarfPattern, SelectionResult, SelectionTask } from '../model/selection.js';
import { initializeSelection } from '../model/selection-controller.js';
import { DollPicture } from './DollPicture';
import { ScarfPreview } from './ScarfPreview';

import './selection.css';

type SelectionController = ReturnType<typeof initializeSelection>;

export function SelectionGame({
  task,
  paused,
  onComplete,
}: {
  task: SelectionTask;
  paused: boolean;
  onComplete: (summary: SelectionResult) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<SelectionController | null>(null);
  const pausedRef = useRef(paused);
  const [previewPattern, setPreviewPattern] = useState<ScarfPattern | null>(null);
  const moving = Boolean(task.level.travel);
  useEffect(() => {
    if (!rootRef.current) return;
    const controller = initializeSelection(
      rootRef.current,
      task,
      onComplete,
      task.level.showScarfPreview ? setPreviewPattern : undefined,
    );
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
    <div
      className={`matryoshka-selection-game${moving ? ' matryoshka-moving-game' : ''}`}
      ref={rootRef}
    >
      <div className="matryoshka-selection-hud">
        <p className="matryoshka-eyebrow">
          {moving ? 'Поймай нужную' : 'Найди матрёшек'} · {task.level.id} · {task.level.title}
        </p>
        <h3 id="selection-instruction">{task.instruction}</h3>
        <p className="matryoshka-help">
          {moving
            ? 'Наведи курсор на подходящую матрёшку, чтобы поймать её. На сенсорном экране — коснись фигуры.'
            : 'Tab или стрелки — выбрать матрёшку, Enter или пробел — подтвердить. Мышью выбери фигуру, затем нажми «Ответить». Escape — выйти из выбора.'}
        </p>
        <div className="matryoshka-scoreboard">
          <p>
            Найдено <output data-selection-progress>0 из {task.level.required}</output>
          </p>
          <p>
            Ошибки <output data-selection-errors>0</output>
          </p>
          <p>
            Осталось{' '}
            <output className="matryoshka-selection-time" data-selection-time>
              {task.level.seconds} с
            </output>
          </p>
        </div>
        <p
          className="matryoshka-status"
          role="status"
          aria-live="polite"
          aria-atomic="true"
          data-selection-status
        >
          {moving ? 'Поймай всех подходящих матрёшек.' : 'Выбери всех подходящих матрёшек.'}
        </p>
        {task.level.showScarfPreview && <ScarfPreview pattern={previewPattern} />}
      </div>
      <div
        className={`matryoshka-selection-board${moving ? ' matryoshka-moving-board' : ''}`}
        data-moving-board={moving ? '' : undefined}
        role="group"
        aria-label="Матрёшки для выбора"
        aria-describedby="selection-instruction"
      >
        {task.dolls.map((doll) => {
          const color = selectionColors.find((value) => value.id === doll.color)!;
          const pattern = selectionPatterns.find((value) => value.id === doll.pattern)!;
          return (
            <div className="matryoshka-choice-home" key={doll.id}>
              <button
                className="matryoshka-choice"
                type="button"
                data-choice={doll.id}
                aria-label={`${doll.name}, ${color.label.toLocaleLowerCase('ru')} сарафан, платочек ${pattern.label.toLocaleLowerCase('ru')}`}
                style={
                  { '--doll-color': color.value, '--choice-scale': doll.size } as CSSProperties
                }
              >
                <DollPicture pattern={doll.pattern} />
                <strong>{doll.name}</strong>
                <span>{moving ? color.label : `${color.label} сарафан`}</span>
                <span>
                  {moving ? pattern.label : `Платочек ${pattern.label.toLocaleLowerCase('ru')}`}
                </span>
                <span className="matryoshka-choice-mark" data-choice-mark />
              </button>
            </div>
          );
        })}
      </div>
      {moving && (
        <div className="matryoshka-caught">
          <section aria-label="Найденные матрёшки">
            <h4>Найденные</h4>
            <div className="matryoshka-caught-list" data-caught-correct />
            <p className="matryoshka-caught-empty">Здесь будут подходящие матрёшки.</p>
          </section>
          <section aria-label="Ошибочные ответы">
            <h4>Не подходят</h4>
            <div className="matryoshka-caught-list" data-caught-wrong />
            <p className="matryoshka-caught-empty">Здесь будут неверно выбранные фигуры.</p>
          </section>
        </div>
      )}
      {!moving && (
        <button className="matryoshka-button" type="button" data-selection-confirm>
          Ответить
        </button>
      )}
    </div>
  );
}
