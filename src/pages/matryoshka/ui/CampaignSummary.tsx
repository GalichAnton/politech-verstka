import { formatActiveTime } from '../model/active-clock.js';
import type { Campaign } from '../model/campaign.js';
import { campaignLength, campaignTotals, maxCampaignScore } from '../model/campaign.js';
import { nestingLevels } from '../model/nesting.js';
import type { SaveOutcome } from '../model/results.js';
import { selectionLevels } from '../model/selection.js';
import { ResultSaveNotice } from './ResultSaveNotice';

export function CampaignSummary({
  campaign,
  onRestart,
  onTraining,
  onMenu,
  onRanking,
  onRetry,
  saveOutcome,
}: {
  campaign: Campaign;
  onRestart: () => void;
  onTraining: () => void;
  onMenu: () => void;
  onRanking: () => void;
  onRetry: () => void;
  saveOutcome: SaveOutcome | null;
}) {
  const totals = campaignTotals(campaign);
  return (
    <section className="matryoshka-panel" aria-label="Итог полного прохождения">
      <p className="matryoshka-lead">
        Все девять заданий позади! Можно начать новую попытку или потренироваться отдельно.
      </p>
      <dl className="matryoshka-summary">
        <div>
          <dt>Общий счёт</dt>
          <dd>
            {totals.score} из {maxCampaignScore}
          </dd>
        </div>
        <div>
          <dt>Успешно</dt>
          <dd>
            {totals.successes} из {campaignLength}
          </dd>
        </div>
        <div>
          <dt>Ошибки</dt>
          <dd>{totals.errors}</dd>
        </div>
        <div>
          <dt>Активное время</dt>
          <dd>{formatActiveTime(totals.elapsedMs)}</dd>
        </div>
      </dl>
      <ResultSaveNotice outcome={saveOutcome} onRetry={onRetry} />
      <div
        className="matryoshka-results-scroll"
        role="region"
        aria-label="Таблица результатов девяти заданий"
        tabIndex={0}
      >
        <table className="matryoshka-results-table">
          <caption>Результат каждого задания</caption>
          <thead>
            <tr>
              <th scope="col">Задание</th>
              <th scope="col">Результат</th>
              <th scope="col">Ошибки</th>
              <th scope="col">Очки</th>
              <th scope="col">Время</th>
            </tr>
          </thead>
          <tbody>
            {campaign.results.map((result) => (
              <tr key={result.levelId}>
                <th scope="row">
                  {result.levelId}.{' '}
                  {result.kind === 'nesting'
                    ? nestingLevels[result.levelId].title
                    : selectionLevels[result.levelId].title}
                </th>
                <td>
                  {result.success ? 'Выполнено' : 'Время вышло'}
                  <span className="matryoshka-result-progress">
                    {result.kind === 'nesting' ? 'Вложено' : 'Найдено'} {result.found} из{' '}
                    {result.required}
                  </span>
                </td>
                <td>{result.errors}</td>
                <td>{result.score}</td>
                <td>{formatActiveTime(result.elapsedMs)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="matryoshka-small">
        Паузы, инструкции и анимации не входят в активное время. Сохранённые итоги можно открыть из
        локального рейтинга после обновления страницы.
      </p>
      <div className="matryoshka-actions">
        <button
          className="matryoshka-button matryoshka-button-secondary"
          type="button"
          onClick={onRanking}
        >
          Локальный рейтинг
        </button>
        <button className="matryoshka-button" type="button" onClick={onRestart}>
          Новое прохождение
        </button>
        <button
          className="matryoshka-button matryoshka-button-secondary"
          type="button"
          onClick={onTraining}
        >
          К тренировкам
        </button>
        <button className="matryoshka-text-button" type="button" onClick={onMenu}>
          В меню
        </button>
      </div>
    </section>
  );
}
