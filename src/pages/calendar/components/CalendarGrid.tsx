import type {
  WorkoutListItem,
} from '../../../entities/workout/read-models';

import type {
  CalendarDay,
} from '../calendar.types';

import {
  WEEKDAY_LABELS,
  WORKOUT_STATUS_COLORS,
  WORKOUT_STATUS_LABELS,
} from '../calendar.config';

import {
  formatCalendarDay,
} from '../calendar.utils';

interface Props {
  days: CalendarDay[];
  selectedDate: string;
  today: string;
  workoutsByDate: Map<string, WorkoutListItem>;
  onSelect: (date: string) => void;
}

export function CalendarGrid({
  days,
  selectedDate,
  today,
  workoutsByDate,
  onSelect,
}: Props) {
  return (
    <div className="calendar-grid">
      {WEEKDAY_LABELS.map(label => (
        <div
          key={label}
          className="calendar-weekday"
        >
          {label}
        </div>
      ))}

      {days.map(day => {
        const item = workoutsByDate.get(day.date);
        const status = item?.workout.status;

        const classes = [
          'calendar-day',
          !day.isCurrentMonth
            ? 'calendar-day-outside'
            : '',
          day.date === today
            ? 'calendar-day-today'
            : '',
          day.date === selectedDate
            ? 'calendar-day-selected'
            : '',
        ].filter(Boolean).join(' ');

        return (
          <button
            key={day.date}
            type="button"
            className={classes}
            aria-pressed={day.date === selectedDate}
            aria-current={
              day.date === today
                ? 'date'
                : undefined
            }
            aria-label={[
              formatCalendarDay(day.date),
              status
                ? WORKOUT_STATUS_LABELS[status]
                : 'Нет тренировки',
            ].join(', ')}
            onClick={() => onSelect(day.date)}
          >
            <span>{day.dayNumber}</span>

            <span
              className="calendar-status-dot"
              style={{
                backgroundColor: status
                  ? WORKOUT_STATUS_COLORS[status]
                  : 'transparent',
              }}
            />
          </button>
        );
      })}
    </div>
  );
}
