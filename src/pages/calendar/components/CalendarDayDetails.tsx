import {
  CalendarPlus,
  Dumbbell,
} from 'lucide-react';

import type {
  WorkoutListItem,
} from '../../../entities/workout/read-models';

import {
  WORKOUT_STATUS_LABELS,
  WORKOUT_STATUS_COLORS,
} from '../calendar.config';

import {
  formatCalendarDay,
} from '../calendar.utils';

interface Props {
  date: string;
  item?: WorkoutListItem;
  isLoading: boolean;
  error: string | null;
  onCreate?: () => void;
  onOpen?: () => void;
}

export function CalendarDayDetails({
  date,
  item,
  isLoading,
  error,
  onCreate,
  onOpen,
}: Props) {
  return (
    <section className="calendar-day-details">
      <h2>{formatCalendarDay(date)}</h2>

      {isLoading ? (
        <p className="calendar-muted">
          Загрузка...
        </p>
      ) : error ? (
        <p role="alert" className="calendar-error">
          {error}
        </p>
      ) : item ? (
        <div className="calendar-workout-card">
          <div className="calendar-workout-heading">
            <Dumbbell size={22} />
            <strong>{item.workout.name}</strong>
          </div>

          <div className="calendar-workout-status">
            <span
              className="calendar-status-dot"
              style={{
                backgroundColor:
                  WORKOUT_STATUS_COLORS[
                    item.workout.status
                  ],
              }}
            />
            {WORKOUT_STATUS_LABELS[
              item.workout.status
            ]}
          </div>

          <div className="calendar-muted">
            Упражнений: {item.exerciseCount}
            {' · '}
            Подходов: {item.progress.plannedSetCount}
          </div>

          <div className="calendar-progress-label">
            <span>Выполнение плана</span>
            <strong>
              {item.progress.completionPercent}%
            </strong>
          </div>

          <progress
            className="calendar-progress"
            value={item.progress.completionPercent}
            max={100}
          />

          <button
            type="button"
            className="calendar-primary-button"
            disabled={!onOpen}
            onClick={onOpen}
          >
            Открыть тренировку
          </button>
        </div>
      ) : (
        <div className="calendar-empty-day">
          <CalendarPlus size={36} />

          <p>Тренировка не запланирована</p>

          <button
            type="button"
            className="calendar-primary-button"
            disabled={!onCreate}
            onClick={onCreate}
          >
            Добавить тренировку
          </button>
        </div>
      )}
    </section>
  );
}
