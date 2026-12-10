import { db } from '../database';

import type {
  UUID,
} from '../../entities/base';

import {
  WorkoutStatus,
} from '../../entities/workout-types';

import type {
  WorkoutDetails,
} from '../../entities/workout/read-models';

import {
  now,
} from '../../shared/lib/entity';

import {
  getWorkoutReadTables,
  readWorkoutDetails,
} from './workout-read';

export async function startWorkout(
  userId: UUID,
  workoutId: UUID,
): Promise<WorkoutDetails> {
  return db.transaction(
    'rw',
    getWorkoutReadTables(),
    async () => {
      const workout = await db.workouts.get(
        workoutId,
      );

      if (!workout || workout.ownerId !== userId) {
        throw new Error(
          'Тренировка не найдена.',
        );
      }

      if (
        workout.status === WorkoutStatus.IN_PROGRESS
      ) {
        return readWorkoutDetails(workout);
      }

      if (
        workout.status !== WorkoutStatus.PLANNED
      ) {
        throw new Error(
          'Начать можно только запланированную тренировку.',
        );
      }

      const activeWorkout = await db.workouts
        .where('[ownerId+status]')
        .equals([
          userId,
          WorkoutStatus.IN_PROGRESS,
        ])
        .first();

      if (activeWorkout) {
        throw new Error(
          `Уже выполняется тренировка «${activeWorkout.name}». ` +
          'Сначала завершите её.',
        );
      }

      const timestamp = now();

      const updatedWorkout = {
        ...workout,
        status: WorkoutStatus.IN_PROGRESS,
        startedAt: timestamp,
        updatedAt: timestamp,
        updatedBy: userId,
      };

      await db.workouts.put(updatedWorkout);

      return readWorkoutDetails(updatedWorkout);
    },
  );
}
