import { useLiveQuery } from 'dexie-react-hooks';

import type { UUID } from '../../../entities/base';

import type {
  WorkoutListItem,
} from '../../../entities/workout/read-models';

import {
  workoutRepository,
} from '../../../db/repositories/workout.repository';

export function useCalendarWorkouts(
  userId: UUID,
  dateFrom: string,
  dateTo: string,
) {
  const result = useLiveQuery(
    async () => {
      try {
        const workouts =
          await workoutRepository.getAll(
            userId,
            { dateFrom, dateTo },
          );

        return {
          workouts,
          error: null,
        };
      } catch (error) {
        return {
          workouts: [] as WorkoutListItem[],
          error: error instanceof Error
            ? error.message
            : 'Не удалось загрузить тренировки.',
        };
      }
    },
    [userId, dateFrom, dateTo],
  );

  const workouts = result?.workouts ?? [];

  const workoutsByDate = new Map(
    workouts.map(item => [
      item.workout.workoutDate,
      item,
    ]),
  );

  return {
    workouts,
    workoutsByDate,
    isLoading: result === undefined,
    error: result?.error ?? null,
  };
}
