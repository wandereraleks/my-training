import {
  getLocalWorkoutDate,
} from '../../entities/workout/workout-date';

import type {
  CalendarMonth,
  CalendarDay,
} from './calendar.types';

export function getCalendarMonth(
  date: Date = new Date(),
): CalendarMonth {
  return {
    year: date.getFullYear(),
    month: date.getMonth(),
  };
}

export function parseCalendarDate(
  date: string,
): Date {
  return new Date(`${date}T12:00:00`);
}

export function shiftCalendarMonth(
  value: CalendarMonth,
  offset: number,
): CalendarMonth {
  return getCalendarMonth(
    new Date(
      value.year,
      value.month + offset,
      1,
      12,
    ),
  );
}

export function getCalendarDays(
  value: CalendarMonth,
): CalendarDay[] {
  const first = new Date(
    value.year,
    value.month,
    1,
    12,
  );

  const offset = (first.getDay() + 6) % 7;

  const daysInMonth = new Date(
    value.year,
    value.month + 1,
    0,
    12,
  ).getDate();

  const cellCount =
    Math.ceil((offset + daysInMonth) / 7) * 7;

  return Array.from(
    { length: cellCount },
    (_, index) => {
      const date = new Date(
        value.year,
        value.month,
        index - offset + 1,
        12,
      );

      return {
        date: getLocalWorkoutDate(date),
        dayNumber: date.getDate(),
        isCurrentMonth:
          date.getMonth() === value.month,
      };
    },
  );
}

export function formatCalendarMonth(
  value: CalendarMonth,
): string {
  const label = new Intl.DateTimeFormat(
    'ru-RU',
    {
      month: 'long',
      year: 'numeric',
    },
  ).format(
    new Date(value.year, value.month, 1, 12),
  );

  return label.charAt(0).toUpperCase() +
    label.slice(1);
}

export function formatCalendarDay(
  value: string,
): string {
  const label = new Intl.DateTimeFormat(
    'ru-RU',
    {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    },
  ).format(parseCalendarDate(value));

  return label.charAt(0).toUpperCase() +
    label.slice(1);
}
