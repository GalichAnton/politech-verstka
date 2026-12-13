import type { SaveOutcome } from '../model/results.js';

export function ResultSaveNotice({
  outcome,
  onRetry,
}: {
  outcome: SaveOutcome | null;
  onRetry: () => void;
}) {
  if (!outcome) return null;
  return (
    <div className="matryoshka-storage-note" role={outcome.status === 'saved' ? 'status' : 'alert'}>
      {outcome.status === 'saved' ? (
        <p>
          Результат сохранён в этом браузере.{' '}
          {outcome.isBest
            ? 'Это лучший результат игрока.'
            : 'В рейтинге остаётся лучший результат игрока.'}
        </p>
      ) : (
        <>
          <p>Не удалось сохранить результат в этом браузере. Итог остаётся на экране.</p>
          {outcome.reason === 'invalid' && (
            <p>
              Сохранённые результаты повреждены или имеют неизвестный формат. Они остались без
              изменений.
            </p>
          )}
          {outcome.reason === 'profile' && (
            <p>
              Профиль игрока недоступен в хранилище. Результат пока нельзя привязать к сохранённому
              игроку.
            </p>
          )}
          {outcome.reason === 'conflict' && (
            <p>Для этой попытки уже сохранены другие данные. Они остались без изменений.</p>
          )}
          <button
            className="matryoshka-button matryoshka-button-secondary"
            type="button"
            onClick={onRetry}
          >
            Повторить сохранение
          </button>
        </>
      )}
    </div>
  );
}
