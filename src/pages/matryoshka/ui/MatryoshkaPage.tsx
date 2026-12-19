import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { Link } from 'react-router';

import { PageIntro } from '@shared/ui/page-intro';

import { formatActiveTime } from '../model/active-clock.js';
import type { Campaign, ExerciseId, ExerciseResult } from '../model/campaign.js';
import {
  campaignReducer,
  campaignTotals,
  createCampaign,
  isNestingExercise,
  nextTrainingExercise,
} from '../model/campaign.js';
import {
  campaignPhase,
  campaignScreens,
  maxPlayerNameLength,
  pointsPerError,
  pointsPerExercise,
  resultsStorageKey,
} from '../model/constants.js';
import {
  campaignLength,
  campaignOrder,
  maxCampaignScore,
  nestingLesson,
  nestingLevels,
  selectionLesson,
  selectionLevels,
  trainingOrder,
  trainingSections,
} from '../model/exercise-config.js';
import type { NestingResult, NestingTask } from '../model/nesting.js';
import { generateNestingTask } from '../model/nesting.js';
import type { ProfileSession } from '../model/profiles.js';
import {
  chooseProfile,
  enterProfile,
  readProfileSession,
  saveProfileSession,
} from '../model/profiles.js';
import type { ResultsSession, SaveOutcome } from '../model/results.js';
import {
  clearCampaignProgress,
  personalResults,
  readCampaignProgress,
  readResults,
  restoreCampaign,
  saveCampaignProgress,
  saveCompletedCampaign,
} from '../model/results.js';
import type { SelectionResult, SelectionTask } from '../model/selection.js';
import { generateSelectionTask } from '../model/selection.js';
import { CampaignSummary } from './CampaignSummary';
import { DollPicture } from './DollPicture';
import { Leaderboard } from './Leaderboard';
import { NestingGame } from './NestingGame';
import { ResultCelebration } from './ResultCelebration';
import { ResultSaveNotice } from './ResultSaveNotice';
import { SelectionGame } from './SelectionGame';

import './matryoshka.css';
import './shell.css';

type Screen =
  | 'profile'
  | 'menu'
  | 'rules'
  | 'levels'
  | 'lesson'
  | 'game'
  | 'result'
  | 'campaignIntro'
  | 'summary'
  | 'ranking'
  | 'savedResult';

function findProgress(profileId: string | null, archive: ResultsSession) {
  const progress = profileId ? readCampaignProgress(profileId) : null;
  return progress && !archive.attempts.some((attempt) => attempt.id === progress.id)
    ? progress
    : null;
}

function ExitDialog({
  onStay,
  onExit,
  onDiscard,
}: {
  onStay: () => void;
  onExit: () => void;
  onDiscard?: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      className="matryoshka-dialog"
      ref={dialogRef}
      aria-labelledby="matryoshka-exit-title"
      onCancel={(event) => {
        event.preventDefault();
        onStay();
      }}
    >
      <h2 id="matryoshka-exit-title">{onDiscard ? 'Выйти в меню?' : 'Завершить тренировку?'}</h2>
      <p>
        {onDiscard
          ? 'Сможешь продолжить с первого незавершённого задания. Сброс попытки удалит её прогресс и очки.'
          : 'Текущее задание не сохранится. В следующий раз начнёшь заново.'}
      </p>
      <div className="matryoshka-actions">
        <button className="matryoshka-button" type="button" onClick={onStay}>
          Остаться
        </button>
        <button
          className="matryoshka-button matryoshka-button-secondary"
          type="button"
          onClick={onExit}
        >
          {onDiscard ? 'Выйти в меню' : 'Завершить и выйти'}
        </button>
        {onDiscard && (
          <button className="matryoshka-text-button" type="button" onClick={onDiscard}>
            Сбросить попытку
          </button>
        )}
      </div>
    </dialog>
  );
}

export function MatryoshkaPage() {
  const [session, setSession] = useState<ProfileSession>(() => readProfileSession());
  const [navigationScreen, setScreen] = useState<Screen>(() =>
    session.activeProfileId ? 'menu' : 'profile',
  );
  const [savedResults, setSavedResults] = useState<ResultsSession>(() => readResults());
  const [savedProgress, setSavedProgress] = useState(() =>
    findProgress(session.activeProfileId, savedResults),
  );
  const [progressNotice, setProgressNotice] = useState<string | null>(null);
  const checkpoint = useRef<Campaign | null>(null);
  const [saveOutcome, setSaveOutcome] = useState<SaveOutcome | null>(null);
  const [viewedAttemptId, setViewedAttemptId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [trainingResult, setResult] = useState<ExerciseResult | null>(null);
  const [campaign, dispatchCampaign] = useReducer(campaignReducer, null);
  const [trainingExercise, setExercise] = useState<ExerciseId>(trainingOrder.nest[0]!);
  const [teacherMode, setTeacherMode] = useState(false);
  const [selectionTask, setSelectionTask] = useState<SelectionTask | null>(null);
  const [nestingTask, setNestingTask] = useState<NestingTask | null>(null);
  const previousTasks = useRef<Partial<Record<ExerciseId, string>>>({});
  const [paused, setPaused] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const activeProfile = session.profiles.find((profile) => profile.id === session.activeProfileId);

  const screen = campaign ? campaignScreens[campaign.phase] : navigationScreen;
  const exercise = campaign ? campaignOrder[campaign.index]! : trainingExercise;
  const nextTraining = nextTrainingExercise(trainingExercise);
  const finalResult = campaign?.results.length === campaignLength;
  const result = campaign ? (campaign.results.at(-1) ?? null) : trainingResult;
  const totals = campaign ? campaignTotals(campaign) : null;
  const storedAttempt = savedResults.attempts.find((attempt) => attempt.id === viewedAttemptId);
  const storedPlayer = session.profiles.find((profile) => profile.id === storedAttempt?.profileId);
  const storedSaveOutcome: SaveOutcome | null = storedAttempt
    ? {
        status: 'saved',
        session: savedResults,
        attemptId: storedAttempt.id,
        isBest:
          personalResults(savedResults, storedAttempt.profileId).best?.id === storedAttempt.id,
      }
    : null;

  useEffect(() => {
    const refresh = (event: StorageEvent) => {
      const archive = readResults();
      if (event.key === resultsStorageKey || event.key === null) setSavedResults(archive);
      setSavedProgress(findProgress(session.activeProfileId, archive));
    };
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [session.activeProfileId]);

  useEffect(() => {
    if (screen !== 'game') headingRef.current?.focus();
  }, [screen]);
  useEffect(() => {
    if (screen !== 'game') return;
    const pauseWhenHidden = () => {
      if (document.hidden) setPaused(true);
    };
    document.addEventListener('visibilitychange', pauseWhenHidden);
    return () => document.removeEventListener('visibilitychange', pauseWhenHidden);
  }, [screen]);

  const saveArchive = useCallback((finished: Campaign) => {
    const outcome = saveCompletedCampaign(finished);
    setSaveOutcome(outcome);
    setSavedResults(outcome.session);
    if (outcome.status === 'saved') {
      clearCampaignProgress(finished);
      setSavedProgress(findProgress(finished.profileId, outcome.session));
      setProgressNotice(null);
    }
  }, []);

  const completeExercise = useCallback(
    (summary: ExerciseResult) => {
      if (campaign) {
        const action = { type: 'finish' as const, id: campaign.id, result: summary };
        const finished = campaignReducer(campaign, action);
        if (finished !== campaign && finished?.phase === campaignPhase.result) {
          const status = saveCampaignProgress(finished, checkpoint.current);
          if (status === 'conflict') {
            const archive = readResults();
            setSavedResults(archive);
            setSavedProgress(findProgress(campaign.profileId, archive));
            setProgressNotice(
              'Прохождение изменилось в другой вкладке. Открой сохранённый прогресс из меню.',
            );
            dispatchCampaign({ type: 'abandon', id: campaign.id });
            setScreen('menu');
            setPaused(false);
            return;
          }
          if (status === 'saved') {
            checkpoint.current = finished;
            setSavedProgress(finished);
            setProgressNotice(null);
          } else {
            setProgressNotice(
              'Не удалось сохранить текущий прогресс. Попытка доступна в этой вкладке.',
            );
          }
          if (finished.results.length === campaignLength) saveArchive(finished);
        }
        dispatchCampaign(action);
      } else {
        setResult(summary);
        setScreen('result');
      }
      setPaused(false);
    },
    [campaign, saveArchive],
  );
  const completeTraining = useCallback(
    (summary: NestingResult) => completeExercise({ ...summary, kind: 'nesting' }),
    [completeExercise],
  );
  const completeSelection = useCallback(
    (summary: SelectionResult) => completeExercise({ ...summary, kind: 'selection' }),
    [completeExercise],
  );

  function retrySave() {
    if (campaign?.results.length === campaignLength) saveArchive(campaign);
  }

  function openSavedResult(id: string) {
    if (!savedResults.attempts.some((attempt) => attempt.id === id)) return;
    setViewedAttemptId(id);
    navigate('savedResult');
  }

  function prepareExercise(id: ExerciseId) {
    const previousSignature = previousTasks.current[id];
    if (isNestingExercise(id)) {
      const task = generateNestingTask(id, previousSignature);
      previousTasks.current[id] = task.signature;
      setNestingTask(task);
    } else {
      const task = generateSelectionTask(id, previousSignature);
      previousTasks.current[id] = task.signature;
      setSelectionTask(task);
    }
    setResult(null);
    setPaused(false);
    setConfirmExit(false);
  }

  function startTeacherExercise(id: ExerciseId) {
    if (campaign) dispatchCampaign({ type: 'abandon', id: campaign.id });
    setTeacherMode(true);
    setExercise(id);
    prepareExercise(id);
    setScreen('game');
  }

  function startExercise() {
    if (campaign && campaign.phase !== campaignPhase.lesson) return;
    prepareExercise(exercise);
    if (campaign) {
      dispatchCampaign({ type: 'begin', id: campaign.id });
    } else if (teacherMode) setScreen('game');
    else navigate('game');
  }

  function startCampaign() {
    if (!activeProfile) return;
    setSaveOutcome(null);
    setResult(null);
    setPaused(false);
    setConfirmExit(false);
    const archive = readResults();
    const stored = readCampaignProgress(activeProfile.id);
    const completed = stored && archive.attempts.some((attempt) => attempt.id === stored.id);
    const restarting = campaign?.phase === campaignPhase.complete && stored?.id === campaign.id;
    if (stored && !completed && !restarting) {
      checkpoint.current = stored;
      setProgressNotice(null);
      dispatchCampaign({ type: 'resume', campaign: stored });
      if (stored.results.length === campaignLength) saveArchive(stored);
      return;
    }

    const id = crypto.randomUUID();
    const next = createCampaign(id, activeProfile.id);
    const status = saveCampaignProgress(next, stored);
    if (status === 'conflict') {
      setSavedProgress(findProgress(activeProfile.id, readResults()));
      setProgressNotice(
        'Прохождение изменилось в другой вкладке. Нажми ещё раз, чтобы открыть его.',
      );
      return;
    }
    // On a failed replacement, keep the previous persisted snapshot as the next write's guard.
    checkpoint.current = status === 'saved' ? next : stored;
    setSavedProgress(status === 'saved' ? next : findProgress(activeProfile.id, archive));
    setProgressNotice(
      status === 'saved'
        ? null
        : 'Не удалось сохранить текущий прогресс. Попытка доступна в этой вкладке.',
    );
    dispatchCampaign({ type: 'create', id, profileId: activeProfile.id });
  }

  function chooseExercise(next: ExerciseId) {
    setExercise(next);
    navigate('lesson');
  }

  function navigate(next: Screen) {
    if (next === 'ranking') setSavedResults(readResults());
    if (next === 'menu') setSavedProgress(findProgress(session.activeProfileId, readResults()));
    if (campaign) dispatchCampaign({ type: 'abandon', id: campaign.id });
    setTeacherMode(false);
    setPaused(false);
    setConfirmExit(false);
    setScreen(activeProfile || next === 'profile' ? next : 'profile');
    setError(null);
  }

  function acceptProfile(nextSession: ProfileSession) {
    setSession(saveProfileSession(nextSession));
    setName('');
    setError(null);
    setSavedProgress(findProgress(nextSession.activeProfileId, readResults()));
    setProgressNotice(null);
    setScreen('menu');
  }

  function requestExit() {
    setPaused(true);
    setConfirmExit(true);
  }

  function discardCampaign() {
    if (!campaign) return;
    if (!clearCampaignProgress(campaign)) {
      setProgressNotice('Не удалось сбросить сохранённую попытку. Попробуй ещё раз.');
      setConfirmExit(false);
      return;
    }
    setSavedProgress(findProgress(campaign.profileId, readResults()));
    setProgressNotice(null);
    navigate('menu');
  }

  const headings: Record<Screen, string> = {
    profile: 'Как тебя зовут?',
    menu: 'Давай играть!',
    rules: 'Как играть',
    levels: 'Выбери тренировку',
    campaignIntro: 'Полное прохождение',
    summary: 'Прохождение завершено!',
    ranking: 'Локальный рейтинг',
    savedResult: storedPlayer
      ? `Сохранённый результат: ${storedPlayer.name}`
      : 'Сохранённый результат',
    lesson: isNestingExercise(exercise)
      ? nestingLevels[exercise].title
      : selectionLevels[exercise].title,
    game: isNestingExercise(exercise)
      ? `Собери матрёшку · ${exercise}`
      : `${selectionLevels[exercise].travel ? 'Поймай нужную' : 'Найди матрёшек'} · ${exercise}`,
    result: result?.success
      ? result.kind === 'nesting'
        ? 'Все матрёшки дома!'
        : 'Все подходящие матрёшки найдены!'
      : 'Время вышло',
  };

  return (
    <>
      {screen !== 'game' && !teacherMode && (
        <>
          <Link to="/practice">Все учебные работы</Link>
          <PageIntro
            title="Матрёшка"
            description="Находи похожих, сравнивай размеры и собирай матрёшек одну в другую."
          />
        </>
      )}
      <div
        className={`matryoshka-shell${screen === 'game' || teacherMode ? ' matryoshka-play-screen' : ''}${screen === 'game' ? ' matryoshka-active-game' : ''}`}
      >
        <div className="matryoshka-topbar">
          <nav className="matryoshka-teacher" aria-label="Проверка преподавателем">
            {teacherMode ? (
              <>
                <strong>Режим преподавателя</strong>
                <div className="matryoshka-teacher-levels">
                  {campaignOrder.map((id) => (
                    <button
                      className="matryoshka-button matryoshka-button-secondary"
                      type="button"
                      key={id}
                      aria-current={id === exercise ? 'step' : undefined}
                      title={
                        isNestingExercise(id) ? nestingLevels[id].title : selectionLevels[id].title
                      }
                      onClick={() => startTeacherExercise(id)}
                    >
                      {id}
                    </button>
                  ))}
                </div>
                <button
                  className="matryoshka-text-button"
                  type="button"
                  onClick={() => navigate('menu')}
                >
                  Выйти из проверки
                </button>
              </>
            ) : (
              <>
                <button
                  className="matryoshka-button matryoshka-button-secondary"
                  type="button"
                  onClick={() => startTeacherExercise(campaignOrder[0]!)}
                >
                  Режим преподавателя
                </button>
                <span>Быстрый доступ ко всем девяти заданиям</span>
              </>
            )}
          </nav>
          {screen === 'game' && (
            <div className="matryoshka-actions">
              <button
                className="matryoshka-button matryoshka-button-secondary"
                type="button"
                disabled={paused}
                onClick={() => setPaused(true)}
              >
                Пауза и правила
              </button>
              {!teacherMode && (
                <button className="matryoshka-text-button" type="button" onClick={requestExit}>
                  В меню
                </button>
              )}
            </div>
          )}
        </div>
        {progressNotice && screen !== 'game' && (
          <p className="matryoshka-storage-note" role="status">
            {progressNotice}
          </p>
        )}
        {session.storageStatus !== 'ready' && screen !== 'game' && (
          <p className="matryoshka-storage-note" role="status">
            {session.storageStatus === 'invalid'
              ? 'Сохранённые профили не удалось прочитать. Они останутся без изменений. Можно играть без сохранения нового имени.'
              : 'В этом браузере не удалось сохранить профиль. Можно играть, но после обновления новое имя может не сохраниться.'}
          </p>
        )}
        {savedResults.storageStatus !== 'ready' && screen !== 'game' && (
          <div className="matryoshka-storage-note" role="alert">
            <p>
              {savedResults.storageStatus === 'invalid'
                ? 'Сохранённые результаты повреждены или имеют неизвестный формат. Они остались без изменений. Можно играть, но сохранение результатов пока недоступно.'
                : 'Хранилище результатов недоступно. Можно играть; сохранить прохождение пока не получится.'}
            </p>
            <button
              className="matryoshka-text-button"
              type="button"
              onClick={() => setSavedResults(readResults())}
            >
              Проверить хранилище
            </button>
          </div>
        )}
        {activeProfile && screen !== 'profile' && screen !== 'game' && !teacherMode && (
          <div className="matryoshka-player-bar">
            <p>
              Игрок: <strong>{activeProfile.name}</strong>
            </p>
            {(!campaign || campaign.phase === campaignPhase.complete) && (
              <button
                className="matryoshka-text-button"
                type="button"
                onClick={() => navigate('profile')}
              >
                Сменить игрока
              </button>
            )}
          </div>
        )}
        <div className="matryoshka-screen-heading">
          <h2 ref={headingRef} tabIndex={-1}>
            {headings[screen]}
          </h2>
          {['rules', 'levels', 'lesson', 'campaignIntro', 'ranking', 'savedResult'].includes(
            screen,
          ) && (
            <button
              className="matryoshka-text-button"
              type="button"
              onClick={() =>
                campaign
                  ? requestExit()
                  : navigate(
                      screen === 'lesson'
                        ? 'levels'
                        : screen === 'savedResult'
                          ? 'ranking'
                          : 'menu',
                    )
              }
            >
              {screen === 'lesson' && !campaign
                ? 'К тренировкам'
                : screen === 'savedResult'
                  ? 'К рейтингу'
                  : 'В меню'}
            </button>
          )}
        </div>

        {campaign && totals && campaign.phase !== campaignPhase.complete && (
          <section
            className="matryoshka-campaign-progress"
            aria-label="Прогресс полного прохождения"
          >
            <p>
              <strong>
                Задание {campaign.index + 1} из {campaignLength} · {exercise}
              </strong>
            </p>
            <progress
              max={campaignLength}
              value={totals.completed}
              aria-label="Завершено заданий"
            />
            <p>
              Завершено: {totals.completed} из {campaignLength}. Успешно: {totals.successes}. Очки:{' '}
              {totals.score} из {maxCampaignScore}.
            </p>
          </section>
        )}

        {screen === 'campaignIntro' && (
          <section className="matryoshka-panel" aria-label="Перед полным прохождением">
            <p className="matryoshka-lead">
              Девять заданий подряд: найди, поймай и собери матрёшек.
            </p>
            <ol className="matryoshka-rules-list">
              <li>1.1–1.3: выбирай неподвижных матрёшек по цвету, платочку и имени.</li>
              <li>2.1–2.3: лови движущиеся фигуры по условию.</li>
              <li>3.1–3.3: собирай цепочку из трёх матрёшек по размеру, цвету и платочку.</li>
            </ol>
            <p>
              Перед каждым заданием будет инструкция. После победы или истечения времени сможешь
              перейти дальше. Результат завершённого задания засчитывается один раз.
            </p>
            <p>
              За успех даётся до {pointsPerExercise} очков, минус {pointsPerError} за ошибку; за
              истечение времени — 0. Максимум за все задания — {maxCampaignScore} очков. В конце
              увидишь общий счёт и результаты каждого задания.
            </p>
            <p>
              Паузы, чтение инструкций и анимации не расходуют активное время. После обновления или
              возвращения на страницу можно начать первое незавершённое задание заново. Результаты
              завершённых заданий сохраняются.
            </p>
            <p className="matryoshka-small">
              Завершённое прохождение сохраняется автоматически в этом браузере. Последний и лучший
              итоги можно открыть из локального рейтинга. Тренировки и прерванные попытки туда не
              попадают.
            </p>
            <button className="matryoshka-button" type="button" onClick={startCampaign}>
              {savedProgress ? 'Продолжить прохождение' : 'Начать прохождение'}
            </button>
          </section>
        )}

        {screen === 'profile' && (
          <section className="matryoshka-panel matryoshka-welcome" aria-label="Выбор игрока">
            <div>
              <p>Введи имя или выбери свой профиль. Здесь не нужен пароль.</p>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  const entered = enterProfile(session, name);
                  if (entered.error) setError(entered.error);
                  else acceptProfile(entered.session);
                }}
                noValidate
              >
                <label className="matryoshka-label" htmlFor="matryoshka-name">
                  Имя игрока
                </label>
                <input
                  id="matryoshka-name"
                  className="matryoshka-input"
                  name="playerName"
                  autoComplete="off"
                  value={name}
                  aria-invalid={Boolean(error)}
                  aria-describedby={
                    error ? 'matryoshka-name-help matryoshka-name-error' : 'matryoshka-name-help'
                  }
                  onChange={(event) => {
                    setName(event.target.value);
                    setError(null);
                  }}
                />
                <p className="matryoshka-small" id="matryoshka-name-help">
                  От 1 до {maxPlayerNameLength} символов. Профиль хранится только в этом браузере.
                </p>
                {error && (
                  <p className="matryoshka-form-error" id="matryoshka-name-error" role="alert">
                    {error}
                  </p>
                )}
                <div className="matryoshka-actions">
                  <button className="matryoshka-button" type="submit">
                    Войти в игру
                  </button>
                  {activeProfile && (
                    <button
                      className="matryoshka-text-button"
                      type="button"
                      onClick={() => navigate('menu')}
                    >
                      Вернуться в меню
                    </button>
                  )}
                </div>
              </form>
              {session.profiles.length > 0 && (
                <div className="matryoshka-profiles">
                  <h3>Уже играли</h3>
                  <ul>
                    {session.profiles.map((profile) => (
                      <li key={profile.id}>
                        <button
                          className="matryoshka-profile-button"
                          type="button"
                          onClick={() => acceptProfile(chooseProfile(session, profile.id))}
                        >
                          {profile.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div className="matryoshka-welcome-art" aria-hidden="true">
              <DollPicture />
            </div>
          </section>
        )}

        {screen === 'menu' && activeProfile && (
          <section className="matryoshka-panel" aria-label="Главное меню игры">
            <p className="matryoshka-lead">
              Ищи матрёшек по цвету, платочку и имени или собирай их одну в другую.
            </p>
            <div className="matryoshka-menu-grid">
              <button
                className="matryoshka-menu-card"
                type="button"
                onClick={() => navigate('levels')}
              >
                <strong>Тренировка</strong>
                <span>Выбирай задание и пробуй сколько угодно.</span>
              </button>
              <button
                className="matryoshka-menu-card"
                type="button"
                onClick={() => navigate('rules')}
              >
                <strong>Правила</strong>
                <span>Как выбирать, переносить и вкладывать матрёшек.</span>
              </button>
              <button
                className="matryoshka-menu-card"
                type="button"
                onClick={savedProgress ? startCampaign : () => navigate('campaignIntro')}
              >
                <strong>{savedProgress ? 'Продолжить прохождение' : 'Полное прохождение'}</strong>
                <span>
                  {savedProgress
                    ? savedProgress.results.length === campaignLength
                      ? 'Открыть итог.'
                      : `Задание ${campaignOrder[savedProgress.index]} · завершено ${savedProgress.results.length} из ${campaignLength}.`
                    : 'Девять заданий подряд и общий результат.'}
                </span>
              </button>
              <button
                className="matryoshka-menu-card"
                type="button"
                onClick={() => navigate('ranking')}
              >
                <strong>Локальный рейтинг</strong>
                <span>Лучшие результаты и сохранённые прохождения.</span>
              </button>
            </div>
            <p className="matryoshka-small">
              В тренировке можно повторять любое задание. В полном прохождении результаты девяти
              заданий складываются.
            </p>
          </section>
        )}

        {screen === 'rules' && (
          <section className="matryoshka-panel" aria-label="Правила игры">
            <p>
              У матрёшек бывают разные размеры, сарафаны, платочки и имена. В каждом задании
              внимательно читай, кого нужно найти или собрать.
            </p>
            <ol className="matryoshka-rules-list">
              <li>
                Полное прохождение идёт от 1.1 до 3.3. После времени тоже можно идти дальше. Повтор
                отдельного задания доступен в тренировке.
              </li>
              <li>
                В «Поймай нужную» наведи курсор на подходящие фигуры, свободно движущиеся по полю.
                На сенсорном экране коснись фигуры. После ответа они останавливаются в области
                найденных или ошибочных ответов. Пауза останавливает движение.
              </li>
              <li>
                В заданиях «Найди матрёшек» перемещай выбор клавишей Tab или стрелками, подтверждай
                Enter или пробелом. Мышью выбери фигуру и нажми «Ответить». Подходящие фигуры
                отмечаются, за неподходящую добавляется одна ошибка. Повторный ответ на ту же фигуру
                не засчитывается.
              </li>
              <li>
                Когда указаны два признака, должны совпадать оба. За завершённое задание даётся до
                {pointsPerExercise} очков, минус {pointsPerError} за ошибку. Если время вышло — 0
                очков.
              </li>
              <li>В сборке сначала вкладывай самую маленькую матрёшку в следующую по размеру.</li>
              <li>
                Во всех заданиях на вложение собирай три фигуры. Если указан цвет или узор платочка,
                все три должны ему соответствовать. Остальные оставь снаружи.
              </li>
              <li>
                Затем переноси уже собранную матрёшку в следующую большую. Пропускать промежуточный
                размер нельзя.
              </li>
              <li>
                Перетаскивай фигуру мышью или пальцем. Ещё можно нажать на переносимую матрёшку,
                затем на принимающую.
              </li>
              <li>
                В сборке с клавиатуры используй Tab и Enter или пробел. Escape отменяет выбор.
              </li>
              <li>
                Если отпустишь фигуру на фоне, она вернётся без ошибки. Попытка неверного вложения
                добавит одну ошибку.
              </li>
            </ol>
            <p>
              В локальном рейтинге показывается лучший результат каждого игрока: сначала очки, затем
              число успешных заданий, затем меньшее активное время. При полном равенстве личный
              рекорд остаётся прежним.
            </p>
            <p>
              Пауза скрывает поле и сохраняет текущую сборку. После выхода или обновления полное
              прохождение можно продолжить с первого незавершённого задания. Оно начнётся заново, а
              очки за завершённые задания сохранятся.
            </p>
            <button className="matryoshka-button" type="button" onClick={() => navigate('levels')}>
              Выбрать тренировку
            </button>
          </section>
        )}

        {screen === 'levels' && (
          <section className="matryoshka-levels" aria-label="Доступные тренировки">
            {trainingSections.map(({ title, description, ids }) => (
              <article className="matryoshka-panel" key={title}>
                <h3>{title}</h3>
                <p>{description}</p>
                <div className="matryoshka-exercise-list">
                  {ids.map((id) => (
                    <button
                      className="matryoshka-button"
                      type="button"
                      key={id}
                      onClick={() => chooseExercise(id)}
                    >
                      {id}.{' '}
                      {isNestingExercise(id) ? nestingLevels[id].title : selectionLevels[id].title}
                    </button>
                  ))}
                </div>
              </article>
            ))}
          </section>
        )}

        {screen === 'lesson' && (
          <section className="matryoshka-panel" aria-label="Инструкция перед заданием">
            {isNestingExercise(exercise) ? (
              <>
                <p className="matryoshka-lead">Маленькая в среднюю, собранная средняя в большую.</p>
                <p>{nestingLesson[nestingLevels[exercise].criterion]}</p>
                <p>
                  Всего фигур на поле: {nestingLevels[exercise].total}, в цепочке всегда три. Нужно
                  выполнить два вложения. Время — {nestingLevels[exercise].seconds} секунд. Условие
                  появится на игровом поле.
                </p>
                <p>
                  Перетащи фигуру или выбери источник и цель двумя нажатиями. Доступны Tab, Enter,
                  пробел и Escape. За неверное вложение добавится одна ошибка. Пауза и анимация
                  останавливают время.
                </p>
              </>
            ) : (
              <>
                <p className="matryoshka-lead">Найди всех подходящих матрёшек.</p>
                <p>{selectionLesson[selectionLevels[exercise].criterion]}</p>
                {selectionLevels[exercise].travel && (
                  <p>
                    Матрёшки движутся по всему полю и меняют направление у его границ. Наведи курсор
                    на подходящую матрёшку, чтобы поймать её. На сенсорном экране коснись фигуры.
                    Пойманные фигуры остановятся в областях «Найденные» и «Не подходят». Пауза
                    остановит время и движение; после неё фигуры продолжат с прежнего места.
                  </p>
                )}
                <p>
                  На поле будет {selectionLevels[exercise].total} матрёшек. Нужно найти{' '}
                  {selectionLevels[exercise].required}. Время — {selectionLevels[exercise].seconds}{' '}
                  секунд, отсчёт начнётся после кнопки «
                  {campaign ? 'Начать задание' : 'Начать тренировку'}».
                </p>
                {!selectionLevels[exercise].travel && (
                  <p>
                    Tab или стрелки перемещают выбор между матрёшками, Enter или пробел подтверждают
                    ответ. Мышью выбери фигуру и нажми «Ответить». Escape выводит из выбора.
                  </p>
                )}
                <p>За неверный выбор добавится одна ошибка. Пауза остановит время.</p>
              </>
            )}
            <p className="matryoshka-small">
              {campaign
                ? 'После обновления продолжи с этого задания. Оно начнётся заново, а результаты завершённых заданий сохранятся.'
                : 'После обновления тренировку нужно будет начать заново.'}
            </p>
            <button className="matryoshka-button" type="button" onClick={startExercise}>
              {campaign ? 'Начать задание' : 'Начать тренировку'}
            </button>
          </section>
        )}

        {screen === 'game' && (activeProfile || teacherMode) && (
          <>
            {paused && (
              <section className="matryoshka-pause-panel" aria-label="Игра на паузе">
                <h3>Игра на паузе</h3>
                <p>
                  <strong>
                    {isNestingExercise(exercise)
                      ? nestingTask?.instruction
                      : selectionTask?.instruction}
                  </strong>
                </p>
                <p>
                  {isNestingExercise(exercise)
                    ? nestingLesson[nestingLevels[exercise].criterion]
                    : selectionLesson[selectionLevels[exercise].criterion]}
                </p>
                <p>
                  {isNestingExercise(exercise)
                    ? 'Перетаскивай матрёшек по размеру: маленькую в среднюю, среднюю в большую. За неверное вложение — одна ошибка.'
                    : selectionLevels[exercise].travel
                      ? 'Наведи курсор на подходящую фигуру. На сенсорном экране коснись её. За неверный ответ — одна ошибка.'
                      : 'Tab или стрелки перемещают выбор, Enter или пробел подтверждают ответ. Мышью выбери фигуру и нажми «Ответить». За неверный ответ — одна ошибка.'}
                </p>
                <p>Время остановлено. Нажми «Продолжить», когда будешь готов.</p>
                <button
                  className="matryoshka-button"
                  type="button"
                  onClick={() => setPaused(false)}
                >
                  Продолжить
                </button>
              </section>
            )}
            {isNestingExercise(exercise)
              ? nestingTask && (
                  <NestingGame
                    key={nestingTask.signature}
                    task={nestingTask}
                    paused={paused}
                    onComplete={completeTraining}
                  />
                )
              : selectionTask && (
                  <SelectionGame
                    key={selectionTask.signature}
                    task={selectionTask}
                    paused={paused}
                    onComplete={completeSelection}
                  />
                )}
          </>
        )}

        {screen === 'result' && result && (
          <section
            className="matryoshka-panel"
            aria-label={campaign ? 'Результат задания' : 'Результат тренировки'}
          >
            <div className={result.success ? 'matryoshka-result-success' : undefined}>
              {result.success && <ResultCelebration />}
              <p className="matryoshka-lead">
                {result.success
                  ? result.kind === 'nesting'
                    ? 'Три подходящие матрёшки собраны в одну. Получилось!'
                    : 'Ты нашёл всех матрёшек по условию. Отличная работа!'
                  : campaign
                    ? 'Время этого задания вышло. Можно продолжить прохождение.'
                    : 'Попробуй ещё раз: появится новое случайное задание.'}
              </p>
            </div>
            <dl className="matryoshka-summary">
              <div>
                <dt>{result.kind === 'nesting' ? 'Вложено' : 'Найдено'}</dt>
                <dd>
                  {result.found} из {result.required}
                </dd>
              </div>
              <div>
                <dt>Ошибки</dt>
                <dd>{result.errors}</dd>
              </div>
              <div>
                <dt>Очки</dt>
                <dd>{result.score}</dd>
              </div>
              <div>
                <dt>Активное время</dt>
                <dd>{formatActiveTime(result.elapsedMs)}</dd>
              </div>
            </dl>
            <p>
              {campaign
                ? 'Результат задания учтён в общем счёте. Переиграть его можно будет отдельно в тренировке.'
                : teacherMode
                  ? 'Режим преподавателя. Выберите любое задание на панели выше. Результат проверки не участвует в рейтинге.'
                  : 'Это тренировка: результат не записывается в рейтинг. При повторе появится новый случайный вариант.'}
            </p>
            {finalResult && <ResultSaveNotice outcome={saveOutcome} onRetry={retrySave} />}
            <div className="matryoshka-actions">
              {campaign ? (
                <>
                  <button
                    className="matryoshka-button"
                    type="button"
                    onClick={() => dispatchCampaign({ type: 'next', id: campaign.id })}
                  >
                    {finalResult ? 'Посмотреть итог' : 'Следующее задание'}
                  </button>
                  {!finalResult && (
                    <button className="matryoshka-text-button" type="button" onClick={requestExit}>
                      В меню
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button className="matryoshka-button" type="button" onClick={startExercise}>
                    Сыграть ещё раз
                  </button>
                  {nextTraining && !teacherMode && (
                    <button
                      className="matryoshka-button matryoshka-button-secondary"
                      type="button"
                      onClick={() => chooseExercise(nextTraining)}
                    >
                      Следующее задание
                    </button>
                  )}
                  {!teacherMode && (
                    <button
                      className="matryoshka-button matryoshka-button-secondary"
                      type="button"
                      onClick={() => navigate('levels')}
                    >
                      К тренировкам
                    </button>
                  )}
                  <button
                    className="matryoshka-text-button"
                    type="button"
                    onClick={() => navigate('menu')}
                  >
                    В меню
                  </button>
                </>
              )}
            </div>
          </section>
        )}

        {screen === 'summary' && campaign && (
          <CampaignSummary
            campaign={campaign}
            onRestart={startCampaign}
            onTraining={() => navigate('levels')}
            onMenu={() => navigate('menu')}
            onRanking={() => navigate('ranking')}
            onRetry={retrySave}
            saveOutcome={saveOutcome}
          />
        )}
        {screen === 'ranking' && (
          <Leaderboard
            results={savedResults}
            profiles={session.profiles}
            activeProfileId={session.activeProfileId}
            onOpen={openSavedResult}
            onRefresh={() => setSavedResults(readResults())}
            onStart={() => navigate('campaignIntro')}
          />
        )}
        {screen === 'savedResult' &&
          (storedAttempt ? (
            <CampaignSummary
              campaign={restoreCampaign(storedAttempt)}
              onRestart={startCampaign}
              onTraining={() => navigate('levels')}
              onMenu={() => navigate('menu')}
              onRanking={() => navigate('ranking')}
              onRetry={() => {}}
              saveOutcome={storedSaveOutcome}
            />
          ) : (
            <section className="matryoshka-panel">
              <p>Сохранённый результат сейчас недоступен. Обнови рейтинг.</p>
              <button
                className="matryoshka-button"
                type="button"
                onClick={() => navigate('ranking')}
              >
                К рейтингу
              </button>
            </section>
          ))}
        {confirmExit && (
          <ExitDialog
            onDiscard={campaign ? discardCampaign : undefined}
            onStay={() => setConfirmExit(false)}
            onExit={() => navigate('menu')}
          />
        )}
      </div>
    </>
  );
}
