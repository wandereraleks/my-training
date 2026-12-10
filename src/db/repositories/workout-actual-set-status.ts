import { db } from '../database';

import type { UUID } from '../../entities/base';

import type {
  ActualSet,
} from '../../entities/workout/model';

import {
  ActualSetStatus,
  WorkoutExerciseStatus,
} from '../../entities/workout/types';

import {
  assertValidActualSetCompletion,
} from '../../entities/workout/actual-set.validation';

import {
  calculateWorkoutExerciseStatus,
} from '../../entities/workout/exercise-status';

import { now } from '../../shared/lib/entity';

import {
  getActualSetContext,
  assertWorkoutIsEditable,
} from './actual-set-context';

export async function setActualSetStatus(
  userId: UUID,
  actualSetId: UUID,
  targetStatus: ActualSetStatus,
): Promise<ActualSet> {
  return db.transaction(
    'rw',
    [
      db.actualSets,
      db.workoutExercises,
      db.workoutBlocks,
      db.workouts,
    ],
    async () => {
      const {
        set,
        exercise,
        workout,
      } = await getActualSetContext(
        userId,
        actualSetId,
      );

      assertWorkoutIsEditable(workout);

      if (
        exercise.status === WorkoutExerciseStatus.EXCLUDED ||
        exercise.status === WorkoutExerciseStatus.REPLACED
      ) {
        throw new Error(
          'Нельзя изменять подходы исключённого или заменённого упражнения.',
        );
      }

      if (
        !Object.values(ActualSetStatus)
          .includes(targetStatus)
      ) {
        throw new Error(
          'Недопустимый статус подхода.',
        );
      }

      if (set.status === targetStatus) {
        return set;
      }

      if (
        set.status !== ActualSetStatus.PENDING &&
        targetStatus !== ActualSetStatus.PENDING
      ) {
        throw new Error(
          'Сначала отмените текущую отметку подхода.',
        );
      }

      if (
        targetStatus === ActualSetStatus.COMPLETED
      ) {
        assertValidActualSetCompletion(
          set,
          exercise.exerciseSnapshot,
        );
      }

      const timestamp = now();

      const updatedSet: ActualSet = {
        ...set,
        status: targetStatus,
        completedAt:
          targetStatus === ActualSetStatus.COMPLETED
            ? timestamp
            : null,
        updatedAt: timestamp,
        updatedBy: userId,
      };

      await db.actualSets.put(updatedSet);

      const exerciseSets = await db.actualSets
        .where('workoutExerciseId')
        .equals(exercise.id)
        .toArray();

      if (
        exerciseSets.some(
          item => item.ownerId !== userId,
        )
      ) {
        throw new Error(
          'Нарушена принадлежность подходов упражнения.',
        );
      }

      const exerciseStatus =
        calculateWorkoutExerciseStatus(
          exerciseSets,
          exercise.status,
        );

      if (exerciseStatus !== exercise.status) {
        await db.workoutExercises.put({
          ...exercise,
          status: exerciseStatus,
          updatedAt: timestamp,
          updatedBy: userId,
        });
      }

      await db.workouts.put({
        ...workout,
        updatedAt: timestamp,
        updatedBy: userId,
      });

      return updatedSet;
    },
  );
}
