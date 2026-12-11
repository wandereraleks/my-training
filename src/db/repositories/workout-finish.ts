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

import type {
  FinishWorkoutInput,
} from '../../entities/workout/inputs';

import {
  assessWorkoutFinish,
  isSameAssessment,
} from '../../entities/workout/finish-policy';

import {
  getWorkoutReadTables,
  readWorkoutDetails,
} from './workout-read';

import {
  now,
} from '../../shared/lib/entity';

export async function finishWorkout(
  userId: UUID,
  workoutId: UUID,
  input: FinishWorkoutInput = {},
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
        workout.status !== WorkoutStatus.IN_PROGRESS
      ) {
        throw new Error(
          'Завершить можно только активную тренировку.',
        );
      }

      const details =
        await readWorkoutDetails(workout);

      const assessment =
        assessWorkoutFinish(details);

      if (
        input.expectedAssessment &&
        !isSameAssessment(
          input.expectedAssessment,
          assessment,
        )
      ) {
        throw new Error(
          'Состояние тренировки изменилось. Проверьте результаты и повторите завершение.',
        );
      }


      if (
        assessment.requiresConfirmation &&
        input.confirmPartial !== true
      ) {
        throw new Error(
          'Необходимо подтвердить завершение тренировки с невыполненными подходами.',
        );
      }

      const timestamp = now();

      const updatedWorkout = {
        ...workout,
        status: assessment.finalStatus,
        finishedAt: timestamp,
        updatedAt: timestamp,
        updatedBy: userId,
      };

      await db.workouts.put(updatedWorkout);

      return readWorkoutDetails(
        updatedWorkout,
      );
    },
  );
}
