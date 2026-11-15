import { useEffect, useRef } from 'react';
import { Link } from 'react-router';

import { PageIntro } from '@shared/ui/page-intro';

import { initializeFoxPuzzle } from '../model/fox-puzzle.js';

import './fox-puzzle.css';

export function TaskFivePage() {
  const puzzleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (puzzleRef.current) return initializeFoxPuzzle(puzzleRef.current);
  }, []);

  return (
    <>
      <Link to="/practice">← Все учебные работы</Link>
      <PageIntro title="Соберите лису" description="Задание 5. Перетаскивание и поворот фигур." />
      <div className="fox-puzzle" ref={puzzleRef}>
        <div className="fox-puzzle-intro">
          <p id="fox-puzzle-instructions">
            Соберите лису в любом месте поля. Поверните детали и подведите их друг к другу, чтобы
            они соединились.
          </p>
          <figure className="fox-puzzle-example">
            <svg
              viewBox="-135 -100 320 185"
              role="img"
              aria-label="Лиса из пяти деталей в собранном виде"
            >
              <use href="#fox-tail" x="106" y="-23" />
              <use href="#fox-hind-leg" x="46" y="43" />
              <use href="#fox-front-leg" x="-47" y="39" />
              <use href="#fox-body" />
              <use href="#fox-head" x="-72" y="-43" />
            </svg>
            <figcaption>Образец</figcaption>
          </figure>
        </div>
        <div className="fox-puzzle-toolbar">
          <div className="fox-puzzle-actions">
            <button type="button" data-rotate>
              ↻ Повернуть на 90°
            </button>
            <button type="button" data-reset>
              Начать заново
            </button>
          </div>
          <output className="fox-puzzle-status" data-status />
        </div>

        <div
          className="fox-puzzle-board"
          role="group"
          aria-label="Поле для сборки лисы"
          aria-describedby="fox-puzzle-instructions"
        >
          <svg className="fox-puzzle-landscape" viewBox="0 0 760 440" aria-hidden="true">
            <path fill="#e1e9d9" d="M0 353c126-25 229 37 371 8 157-32 246-33 389-12v91H0Z" />
            <path fill="#e8eedd" d="M0 386c103 8 184-21 303-6 150 19 292 24 457-9v69H0Z" />
            <g fill="#cbdac6">
              <path d="M34 363v-21H17l11-17h-6l10-15h-5l11-18 11 18h-5l10 15h-6l11 17H42v21Z" />
              <path d="M65 361v-14H54l14-25 14 25H72v14Z" />
              <path d="M722 354v-24h-19l13-19h-7l11-17h-6l12-21 12 21h-6l11 17h-7l13 19h-19v24Z" />
              <path d="M689 355v-14h-11l14-25 14 25h-11v14Z" />
            </g>
          </svg>

          <button className="fox-puzzle-piece" type="button" data-piece="tail" aria-label="Хвост">
            <svg viewBox="-78 -78 156 156" aria-hidden="true">
              <g id="fox-tail">
                <path
                  fill="#bd5324"
                  d="M-45 24C-17 10-25-25 8-35 24-40 43-31 66-43 63-11 47 10 24 15 0 20-12 39-45 33Z"
                />
                <path
                  fill="#df7737"
                  d="M-42 25C-12 8-25-22 8-35 24-40 43-31 66-43 34-6 9-13-11 13-23 25-32 28-42 25Z"
                />
                <path
                  fill="#fff1d6"
                  d="M31-33c11 0 23-4 35-10C63-17 51-1 38 8l1-13-10 1 6-10-10-6 8-5Z"
                />
              </g>
            </svg>
          </button>

          <button
            className="fox-puzzle-piece"
            type="button"
            data-piece="hind"
            aria-label="Задние лапы"
          >
            <svg viewBox="-78 -78 156 156" aria-hidden="true">
              <g id="fox-hind-leg">
                <path
                  fill="#a54826"
                  d="M-8-29c18-8 32 3 35 20L22 12l16 12c7 8-11 11-18 7L7 17 4 4Z"
                />
                <path
                  fill="#d16833"
                  d="M-21-29C-6-42 19-29 18-12 17 1 9 6 8 16l8 11c5 11-15 13-21 5l-8-15 3-19c-9-4-13-13-11-27Z"
                />
                <path fill="#63392d" d="m8 20 8 7c5 11-15 13-21 5l-6-11c6 4 13 4 19-1Z" />
              </g>
            </svg>
          </button>

          <button
            className="fox-puzzle-piece"
            type="button"
            data-piece="front"
            aria-label="Передние лапы"
          >
            <svg viewBox="-78 -78 156 156" aria-hidden="true">
              <g id="fox-front-leg">
                <path fill="#a54826" d="m2-29 18-1 3 31 10 25c0 8-13 10-18 1L6 7Z" />
                <path
                  fill="#dd793e"
                  d="m-18-34 24 3-3 26-11 32c-4 11-20 10-21 3 0-4 4-7 9-9l7-29Z"
                />
                <path fill="#63392d" d="M-20 21c3 4 8 6 12 6-4 11-20 10-21 3 0-4 4-7 9-9Z" />
              </g>
            </svg>
          </button>

          <button
            className="fox-puzzle-piece"
            type="button"
            data-piece="body"
            aria-label="Туловище"
          >
            <svg viewBox="-78 -78 156 156" aria-hidden="true">
              <g id="fox-body">
                <path
                  fill="#dc6d31"
                  d="M-68-25c14-13 31-11 49-5 27 10 47-6 70 2 21 7 29 28 14 44-12 13-36 12-56 9-17-2-30 6-48 3-29-4-45-26-29-53Z"
                />
                <path
                  fill="#ed904d"
                  d="M-65-27c15-12 29-9 46-3 27 10 47-6 70 2 11 4 19 12 21 22C51-22 27-4 6-10c-24-7-42-19-71-17Z"
                />
                <path
                  fill="#fff1d6"
                  d="M-68-24C-61-8-44-5-33 5c5 5 5 16-4 23-24-2-42-18-38-36 1-6 3-11 7-16Z"
                />
              </g>
            </svg>
          </button>

          <button className="fox-puzzle-piece" type="button" data-piece="head" aria-label="Голова">
            <svg viewBox="-78 -78 156 156" aria-hidden="true">
              <g id="fox-head">
                <path fill="#9e482c" d="M-23-10c-5-14-2-27 3-40 13 5 21 16 24 29Z" />
                <path
                  fill="#dd7438"
                  d="M-55 7c12-1 16-4 25-16 7-10 17-15 28-14 2-11 10-22 22-27 6 16 6 28 1 39 12 9 15 23 8 32l10 5C27 42 0 43-17 32-34 27-48 21-55 7Z"
                />
                <path fill="#a84c2c" d="M7-19c2-9 6-16 12-20 4 10 2 18-1 23Z" />
                <path
                  fill="#fff1d6"
                  d="M-53 10c10 4 20 1 32 1 11 1 18 8 29 10 9 2 16 1 21 0l10 5C27 42 0 43-17 32-33 27-45 22-53 10Z"
                />
                <path fill="#3b2d28" d="M-55 6c6-2 13 1 13 4-2 5-7 6-10 4-3-2-5-5-3-8Z" />
                <ellipse cx="-17" cy="0" fill="#3b2d28" rx="3.2" ry="4" />
              </g>
            </svg>
          </button>
        </div>
        <p className="fox-puzzle-keyboard">
          С клавиатуры: Tab выбирает деталь, стрелки перемещают её, R (К) поворачивает.
        </p>
      </div>
    </>
  );
}
