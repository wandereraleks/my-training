import { WorkoutStatus } from '../../entities/workout-types';

export const WEEKDAY_LABELS = [
  'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс',
];

export const WORKOUT_STATUS_LABELS: Record<
  WorkoutStatus,
  string
> = {
  PLANNED: 'Запланирована',
  IN_PROGRESS: 'Выполняется',
  COMPLETED: 'Выполнена',
  PARTIAL: 'Частично выполнена',
};

export const WORKOUT_STATUS_COLORS: Record<
  WorkoutStatus,
  string
> = {
  PLANNED: '#9ca3af',
  IN_PROGRESS: '#2563eb',
  COMPLETED: '#15803d',
  PARTIAL: '#d97706',
};
