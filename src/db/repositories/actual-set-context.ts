import { db } from '../database';

import type { UUID } from '../../entities/base';

import type {
  ActualSet,
  WorkoutExercise,
  WorkoutBlock,
  Workout,
} from '../../entities/workout/model';

import {
  WorkoutStatus,
} from '../../entities/workout-types';

export interface ActualSetContext {
  set: ActualSet;
  exercise: WorkoutExercise;
  block: WorkoutBlock;
  workout: Workout;
}

export async function getActualSetContext(
  userId: UUID,
  actualSetId: UUID,
): Promise<ActualSetContext> {
  const set = await db.actualSets.get(actualSetId);

  if (!set || set.ownerId !== userId) {
    throw new Error('Подход не найден.');
  }

  const exercise = await db.workoutExercises.get(
    set.workoutExerciseId,
  );

  if (!exercise || exercise.ownerId !== userId) {
    throw new Error('Упражнение не найдено.');
  }

  const block = await db.workoutBlocks.get(
    exercise.workoutBlockId,
  );

  if (!block || block.ownerId !== userId) {
    throw new Error('Блок тренировки не найден.');
  }

  const workout = await db.workouts.get(
    block.workoutId,
  );

  if (!workout || workout.ownerId !== userId) {
    throw new Error('Тренировка не найдена.');
  }

  return {
    set,
    exercise,
    block,
    workout,
  };
}

export function assertWorkoutIsEditable(
  workout: Workout,
): void {
  if (
    workout.status !== WorkoutStatus.IN_PROGRESS
  ) {
    throw new Error(
      'Изменять результаты можно только во время активной тренировки.',
    );
  }
}
