import { formatActiveTime } from '../model/active-clock.js';
import { campaignLength, maxCampaignScore } from '../model/exercise-config.js';
import type { PlayerProfile } from '../model/profiles.js';
import type { ResultsSession } from '../model/results.js';
import { buildLeaderboard, personalResults } from '../model/results.js';

export function Leaderboard({
  results,
  profiles,
  activeProfileId,
  onOpen,
  onRefresh,
  onStart,
}: {
  results: ResultsSession;
  profiles: PlayerProfile[];
  activeProfileId: string | null;
  onOpen: (id: string) => void;
  onRefresh: () => void;
  onStart: () => void;
}) {
  const rows = buildLeaderboard(results, profiles);
  const personal = activeProfileId ? personalResults(results, activeProfileId) : null;
  return (
    <section className="matryoshka-panel" aria-label="Локальный рейтинг">
      <p className="matryoshka-lead">Лучший результат каждого игрока в этом браузере.</p>
      <p>
        Выше место при большем счёте, затем при большем числе успешных заданий, затем при меньшем
        активном времени. При равных показателях разных игроков раньше достигнутый результат идёт
        первым.
      </p>
      {personal?.best && (
        <div className="matryoshka-personal-results">
          <p>
            Завершено прохождений: {personal.count}. Твой лучший счёт:{' '}
            <strong>
              {rows.find((row) => row.profile.id === activeProfileId)?.totals.score} из{' '}
              {maxCampaignScore}
            </strong>
            .
          </p>
          <div className="matryoshka-actions">
            <button
              className="matryoshka-button matryoshka-button-secondary"
              type="button"
              onClick={() => onOpen(personal.best!.id)}
            >
              Мой лучший результат
            </button>
            <button
              className="matryoshka-button matryoshka-button-secondary"
              type="button"
              onClick={() => onOpen(personal.last!.id)}
            >
              Последнее прохождение
            </button>
          </div>
        </div>
      )}
      {rows.length ? (
        <div
          className="matryoshka-results-scroll"
          role="region"
          aria-label="Таблица локального рейтинга"
          tabIndex={0}
        >
          <table className="matryoshka-results-table">
            <caption>По одному лучшему результату на игрока</caption>
            <thead>
              <tr>
                <th scope="col">Место</th>
                <th scope="col">Игрок</th>
                <th scope="col">Очки</th>
                <th scope="col">Успешно</th>
                <th scope="col">Активное время</th>
                <th scope="col">Достигнут</th>
                <th scope="col">Итог</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.profile.id} data-current={row.profile.id === activeProfileId}>
                  <td>{index + 1}</td>
                  <th scope="row">
                    {row.profile.name}
                    {row.profile.id === activeProfileId && (
                      <span className="matryoshka-result-progress">Это ты</span>
                    )}
                  </th>
                  <td>{row.totals.score}</td>
                  <td>
                    {row.totals.successes} из {campaignLength}
                  </td>
                  <td>{formatActiveTime(row.totals.elapsedMs)}</td>
                  <td>{new Date(row.attempt.completedAt).toLocaleString('ru-RU')}</td>
                  <td>
                    <button
                      className="matryoshka-text-button"
                      type="button"
                      aria-label={`Результат игрока ${row.profile.name}`}
                      onClick={() => onOpen(row.attempt.id)}
                    >
                      Открыть
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="matryoshka-lead">
          Рейтинг пока пуст. Заверши все девять заданий, чтобы появился первый результат.
        </p>
      )}
      <p className="matryoshka-small">
        Тренировки и прерванные попытки не участвуют. Рейтинг хранится на этом устройстве в этом
        браузере; данные других браузеров и устройств сюда не передаются. Сравниваются результаты
        текущей версии правил.
      </p>
      <div className="matryoshka-actions">
        <button className="matryoshka-button" type="button" onClick={onStart}>
          Полное прохождение
        </button>
        <button
          className="matryoshka-button matryoshka-button-secondary"
          type="button"
          onClick={onRefresh}
        >
          Обновить рейтинг
        </button>
      </div>
    </section>
  );
}
