import {
  useCallback,
  useRef,
} from 'react';

import type {
  WorkoutDetails,
} from '../../entities/workout/read-models';

import {
  acquireWorkoutFinishLock,
  releaseWorkoutFinishLock,
  isWorkoutFinishLocked,
} from '../../features/workout-actual-sets/workout-finish-lock';

import {
  WorkoutFinishButton,
} from './components/WorkoutFinishButton';

import {
  useWorkoutFinish,
} from './hooks/useWorkoutFinish';

import {
  useNavigate,
  useParams,
} from 'react-router-dom';

import {
  ArrowLeft,
  Dumbbell,
  CalendarDays,
  AlertCircle,
} from 'lucide-react';

import {
  useUser,
} from '../../app/providers/useUser';

import {
  ROUTES,
} from '../../shared/config/routes';

import {
  WORKOUT_STATUS_LABELS,
  WORKOUT_STATUS_COLORS,
} from '../calendar/calendar.config';

import {
  formatCalendarDay,
} from '../calendar/calendar.utils';

import {
  useWorkout,
} from './hooks/useWorkout';

import {
  WorkoutStructure,
} from './components/WorkoutStructure';

import {
  WorkoutStatus,
} from '../../entities/workout-types';

import {
  WorkoutStartButton,
} from './components/WorkoutStartButton';

import './workout.css';

export function WorkoutPage() {
  const { currentUser } = useUser();

  const { workoutId } = useParams<{
    workoutId: string;
  }>();

  const navigate = useNavigate();

  const {
    details,
    isLoading,
    error,
  } = useWorkout(
    currentUser.id,
    workoutId,
  );

  function goToCalendar() {
    navigate(ROUTES.CALENDAR);
  }

  if (isLoading) {
    return (
      <div className="workout-page">
        <h1>Тренировка</h1>
        <p className="workout-muted">
          Загрузка...
        </p>
      </div>
    );
  }

  if (error || !details) {
    return (
      <div className="workout-page">
        <h1>Тренировка</h1>

        <section className="workout-empty">
          {error
            ? <AlertCircle size={36} />
            : <Dumbbell size={36} />}

          <strong>
            {error
              ? 'Ошибка загрузки'
              : workoutId
                ? 'Тренировка не найдена'
                : 'Нет тренировки на сегодня'}
          </strong>

          <p>
            {error ??
              (workoutId
                ? 'Выберите тренировку в календаре.'
                : 'Запланируйте тренировку в календаре.')}
          </p>

          <button
            type="button"
            className="workout-primary-button"
            onClick={goToCalendar}
          >
            <CalendarDays size={20} />
            Перейти в календарь
          </button>
        </section>
      </div>
    );
  }

  return (
    <WorkoutContent
      key={details.workout.id}
      userId={currentUser.id}
      details={details}
    />
  );
}

interface WorkoutContentProps {
  userId: string;
  details: WorkoutDetails;
}

function WorkoutContent({
  userId,
  details,
}: WorkoutContentProps) {
  const navigate = useNavigate();

  const { workout, progress } = details;

  const finishGuardRef =
    useRef<(() => boolean) | null>(null);

  const registerFinishGuard = useCallback(
    (guard: (() => boolean) | null) => {
      finishGuardRef.current = guard;
    },
    [],
  );

  const finish = useWorkoutFinish({
    userId,
    details,

    acquireLock: () =>
      finishGuardRef.current?.() === true &&
      acquireWorkoutFinishLock(),

    releaseLock: releaseWorkoutFinishLock,

    onFinished: result => {
      navigate(
        `${ROUTES.WORKOUT}/${result.workout.id}`,
        { replace: true },
      );
    },
  });

  function goToCalendar() {
    if (isWorkoutFinishLocked()) return;

    navigate(ROUTES.CALENDAR);
  }

  return (
    <div className="workout-page">
      <header className="workout-heading">
        <button
          type="button"
          className="workout-back-button"
          aria-label="Вернуться в календарь"
          disabled={finish.isLocked}
          onClick={goToCalendar}
        >
          <ArrowLeft size={22} />
        </button>

        <div className="workout-heading-content">
          <h1>{workout.name}</h1>

          <span className="workout-muted">
            {formatCalendarDay(workout.workoutDate)}
          </span>
        </div>
      </header>

      <section className="workout-overview">
        <div className="workout-status">
          <span
            className="workout-status-dot"
            style={{
              backgroundColor:
                WORKOUT_STATUS_COLORS[workout.status],
            }}
          />

          {WORKOUT_STATUS_LABELS[workout.status]}
        </div>

        <div className="workout-progress-heading">
          <span>Выполнение плана</span>
          <strong>{progress.completionPercent}%</strong>
        </div>

        <progress
          className="workout-progress"
          aria-label="Выполнение плана"
          value={progress.completionPercent}
          max={100}
        />

        <div className="workout-progress-details">
          {progress.plannedSetCount > 0 && (
            <span className="workout-muted">
              Подходы: {progress.completedPlannedSetCount}
              {' / '}
              {progress.plannedSetCount}
            </span>
          )}

          {progress.standaloneBlockCount > 0 && (
            <span className="workout-muted">
              Растяжка: {progress.completedStandaloneBlockCount}
              {' / '}
              {progress.standaloneBlockCount}

              {progress.skippedStandaloneBlockCount > 0 &&
                ` · Пропущено: ${progress.skippedStandaloneBlockCount}`}
            </span>
          )}

          {progress.plannedItemCount === 0 && (
            <span className="workout-muted">
              План пока пуст
            </span>
          )}
        </div>
      </section>

      {workout.status === WorkoutStatus.PLANNED && (
        <WorkoutStartButton
          key={workout.id}
          userId={userId}
          workoutId={workout.id}
        />
      )}

      {workout.status === WorkoutStatus.IN_PROGRESS && (
        <div className="workout-active-notice">
          Тренировка начата

          {workout.startedAt && (
            <span className="workout-muted">
              Время начала: {
                new Date(workout.startedAt)
                  .toLocaleTimeString('ru-RU', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
              }
            </span>
          )}
        </div>
      )}

      {workout.finishedAt && (
        <div className="workout-finished-notice">
          <strong>Результаты сохранены</strong>

          <span className="workout-muted">
            Завершение: {
              new Date(workout.finishedAt)
                .toLocaleString('ru-RU', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
            }
          </span>
        </div>
      )}

      <WorkoutStructure
        key={workout.id}
        workoutId={workout.id}
        blocks={details.blocks}
        workoutStatus={workout.status}
        finishLocked={finish.isLocked}
        registerFinishGuard={registerFinishGuard}
      />

      {workout.status === WorkoutStatus.IN_PROGRESS && (
        <WorkoutFinishButton
          isBusy={finish.isBusy}
          disabled={false}
          assessment={finish.assessment}
          error={finish.error}
          onFinish={() => void finish.requestFinish()}
          onConfirm={() => void finish.confirmFinish()}
          onCancel={finish.cancel}
        />
      )}
    </div>
  );
}

export default WorkoutPage;
