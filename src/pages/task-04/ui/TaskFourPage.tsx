import { useEffect, useRef } from 'react';
import { Link } from 'react-router';

import { PageIntro } from '@shared/ui/page-intro';

import { initializeTaskFour } from '../model/phrases.js';

import './task-four.css';

export function TaskFourPage() {
  const pageRef = useRef<HTMLDivElement>(null);

  // React создаёт макет. Внутри пустых контейнеров работает только нативный DOM.
  useEffect(() => {
    if (pageRef.current) return initializeTaskFour(pageRef.current);
  }, []);

  return (
    <div className="task-four" ref={pageRef}>
      <Link className="back-link" to="/practice">
        ← Все учебные работы
      </Link>
      <PageIntro
        title="Латинские высказывания"
        description="Задание 4. JavaScript и DOM — одна коллекция, три способа вывода."
      />
      <div className="instructions">
        <p className="lead">
          Нажмите «Создать», чтобы добавить случайную фразу с переводом. В каждом примере четыре
          фразы, и ни одна не повторяется.
        </p>
        <p className="hint">
          Фон строк чередуется. Кнопка «Перекрасить» делает каждую чётную строку полужирной. Когда
          фразы закончатся, появится сообщение «Фразы закончились».
        </p>
      </div>

      <div className="examples">
        <div className="content">
          <section className="example" aria-labelledby="table-title" data-example="table">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Способ 01 · content</p>
                <h2 id="table-title">Таблица</h2>
              </div>
              <output className="counter" aria-live="polite" aria-atomic="true">
                Добавлено 0 из 4
              </output>
            </div>
            <p>Латинская фраза и перевод — в двух столбцах новой строки.</p>
            <div className="actions">
              <button type="button" data-action="create" aria-label="Создать строку таблицы">
                Создать
              </button>
              <button
                className="secondary"
                type="button"
                data-action="repaint"
                aria-label="Перекрасить чётные строки таблицы"
              >
                Перекрасить
              </button>
              <button
                className="text-button"
                type="button"
                data-action="reset"
                aria-label="Начать таблицу заново"
              >
                Заново
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Латинский язык</th>
                    <th scope="col">Русский язык</th>
                  </tr>
                </thead>
                <tbody id="phrases-table" />
              </table>
            </div>
            <p className="empty-state">Здесь появится первая пара фраз.</p>
          </section>

          <section className="example" aria-labelledby="paragraph-title" data-example="paragraph">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Способ 02 · content</p>
                <h2 id="paragraph-title">Абзацы</h2>
              </div>
              <output className="counter" aria-live="polite" aria-atomic="true">
                Добавлено 0 из 4
              </output>
            </div>
            <p>Подчёркнутый номер, латинский текст курсивом и обычный перевод.</p>
            <div className="actions">
              <button type="button" data-action="create" aria-label="Создать абзац">
                Создать
              </button>
              <button
                className="secondary"
                type="button"
                data-action="repaint"
                aria-label="Перекрасить чётные абзацы"
              >
                Перекрасить
              </button>
              <button
                className="text-button"
                type="button"
                data-action="reset"
                aria-label="Начать абзацы заново"
              >
                Заново
              </button>
            </div>
            <div className="phrase-output" id="rand" />
            <p className="empty-state">Первый абзац получит номер n=0.</p>
          </section>

          <section className="example" aria-labelledby="list-title" data-example="list">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Способ 03 · aside</p>
                <h2 id="list-title">Вложенный список</h2>
              </div>
              <output className="counter" aria-live="polite" aria-atomic="true">
                Добавлено 0 из 4
              </output>
            </div>
            <p>Нумерованный список: высказывание с переводом на втором уровне.</p>
            <div className="actions">
              <button type="button" data-action="create" aria-label="Создать пункт списка">
                Создать
              </button>
              <button
                className="secondary"
                type="button"
                data-action="repaint"
                aria-label="Перекрасить чётные пункты списка"
              >
                Перекрасить
              </button>
              <button
                className="text-button"
                type="button"
                data-action="reset"
                aria-label="Начать список заново"
              >
                Заново
              </button>
            </div>
            <ol className="phrase-output nested-list" id="phrases-list" />
            <p className="empty-state">Нажмите «Создать», чтобы начать список.</p>
          </section>
        </div>
      </div>
      <p className="footnote">
        Примеры независимы. «Заново» очищает выбранный пример и возвращает все четыре фразы.
      </p>
    </div>
  );
}
