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

  const { workout, progress } = details;

  return (
    <div className="workout-page">
      <header className="workout-heading">
        <button
          type="button"
          className="workout-back-button"
          aria-label="Вернуться в календарь"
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
          userId={currentUser.id}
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

      <WorkoutStructure
        key={workout.id}
        workoutId={workout.id}
        blocks={details.blocks}
        workoutStatus={workout.status}
      />
    </div>
  );
}

export default WorkoutPage;
