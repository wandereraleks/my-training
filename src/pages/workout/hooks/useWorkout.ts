import { useLiveQuery } from 'dexie-react-hooks';

import type { UUID } from '../../../entities/base';

import {
  workoutRepository,
} from '../../../db/repositories/workout.repository';

import {
  getLocalWorkoutDate,
} from '../../../entities/workout/workout-date';

export function useWorkout(
  userId: UUID,
  workoutId?: UUID,
) {
  const today = getLocalWorkoutDate();

  const result = useLiveQuery(
    async () => {
      try {
        const details = workoutId
          ? await workoutRepository.getById(
              userId,
              workoutId,
            )
          : (
              await workoutRepository.getActive(userId)
            ) ?? (
              await workoutRepository.getByDate(
                userId,
                today,
              )
            );

        return {
          details,
          error: null,
        };
      } catch (error) {
        return {
          details: undefined,
          error: error instanceof Error
            ? error.message
            : 'Не удалось загрузить тренировку.',
        };
      }
    },
    [userId, workoutId, today],
  );

  return {
    details: result?.details,
    isLoading: result === undefined,
    error: result?.error ?? null,
  };
}
