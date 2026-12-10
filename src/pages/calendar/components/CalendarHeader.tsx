import {
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

import type {
  CalendarMonth,
} from '../calendar.types';

import {
  formatCalendarMonth,
} from '../calendar.utils';

interface Props {
  month: CalendarMonth;
  onPrevious: () => void;
  onNext: () => void;
  onToday: () => void;
}

export function CalendarHeader({
  month,
  onPrevious,
  onNext,
  onToday,
}: Props) {
  return (
    <div className="calendar-header">
      <div className="calendar-month-navigation">
        <button
          type="button"
          className="calendar-icon-button"
          aria-label="Предыдущий месяц"
          onClick={onPrevious}
        >
          <ChevronLeft size={22} />
        </button>

        <h2>{formatCalendarMonth(month)}</h2>

        <button
          type="button"
          className="calendar-icon-button"
          aria-label="Следующий месяц"
          onClick={onNext}
        >
          <ChevronRight size={22} />
        </button>
      </div>

      <button
        type="button"
        className="calendar-today-button"
        onClick={onToday}
      >
        Сегодня
      </button>
    </div>
  );
}
