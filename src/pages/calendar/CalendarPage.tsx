import { useState } from 'react';

import {
  useUser,
} from '../../app/providers/useUser';

import {
  getLocalWorkoutDate,
} from '../../entities/workout/workout-date';

import {
  WorkoutCreate,
} from '../../features/workout-create/WorkoutCreate';

import {
  getCalendarMonth,
  getCalendarDays,
  shiftCalendarMonth,
  parseCalendarDate,
} from './calendar.utils';

import {
  useCalendarWorkouts,
} from './hooks/useCalendarWorkouts';

import {
  CalendarHeader,
} from './components/CalendarHeader';

import {
  CalendarGrid,
} from './components/CalendarGrid';

import {
  CalendarLegend,
} from './components/CalendarLegend';

import {
  CalendarDayDetails,
} from './components/CalendarDayDetails';

import './calendar.css';

export function CalendarPage() {
  const { currentUser } = useUser();

  const today = getLocalWorkoutDate();

  const [month, setMonth] = useState(
    () => getCalendarMonth(),
  );

  const [selectedDate, setSelectedDate] =
    useState(() => getLocalWorkoutDate());

  const [isCreating, setIsCreating] =
    useState(false);

  const days = getCalendarDays(month);

  const {
    workoutsByDate,
    isLoading,
    error,
  } = useCalendarWorkouts(
    currentUser.id,
    days[0].date,
    days[days.length - 1].date,
  );

  function selectDate(date: string) {
    setSelectedDate(date);

    setMonth(
      getCalendarMonth(parseCalendarDate(date)),
    );
  }

  function changeMonth(offset: number) {
    const next = shiftCalendarMonth(
      month,
      offset,
    );

    const date = getLocalWorkoutDate(
      new Date(next.year, next.month, 1, 12),
    );

    setMonth(next);
    setSelectedDate(date);
  }

  if (isCreating) {
    return (
      <WorkoutCreate
        userId={currentUser.id}
        date={selectedDate}
        onCreated={() => setIsCreating(false)}
        onCancel={() => setIsCreating(false)}
      />
    );
  }

  return (
    <div className="calendar-page">
      <h1>Календарь</h1>

      <section className="calendar-panel">
        <CalendarHeader
          month={month}
          onPrevious={() => changeMonth(-1)}
          onNext={() => changeMonth(1)}
          onToday={() =>
            selectDate(getLocalWorkoutDate())
          }
        />

        <CalendarGrid
          days={days}
          selectedDate={selectedDate}
          today={today}
          workoutsByDate={workoutsByDate}
          onSelect={selectDate}
        />

        <CalendarLegend />
      </section>

      <CalendarDayDetails
        date={selectedDate}
        item={workoutsByDate.get(selectedDate)}
        isLoading={isLoading}
        error={error}
        onCreate={() => setIsCreating(true)}
      />
    </div>
  );
}

export default CalendarPage;
