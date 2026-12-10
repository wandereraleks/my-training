import { db } from '../database';

import type { UUID } from '../../entities/base';

import type {
  Workout,
} from '../../entities/workout/model';

import type {
  WorkoutDetails,
  WorkoutListItem,
  WorkoutBlockDetails,
  WorkoutExerciseDetails,
} from '../../entities/workout/read-models';

import {
  calculateWorkoutProgress,
} from './workout-progress';

export function getWorkoutReadTables() {
  return [
    db.workouts,
    db.workoutBlocks,
    db.workoutExercises,
    db.plannedSets,
    db.actualSets,
    db.exerciseReplacements,
  ];
}

export async function readWorkoutDetails(
  workout: Workout,
): Promise<WorkoutDetails> {
  const userId = workout.ownerId;

  const workoutBlocks = await db.workoutBlocks
    .where('workoutId')
    .equals(workout.id)
    .toArray();

  const blocks: WorkoutBlockDetails[] = [];

  for (const block of workoutBlocks.sort(
    (a, b) => a.sortOrder - b.sortOrder,
  )) {
    if (block.ownerId !== userId) {
      throw new Error(
        'Нарушена целостность блока тренировки.',
      );
    }

    const workoutExercises =
      await db.workoutExercises
        .where('workoutBlockId')
        .equals(block.id)
        .toArray();

    const exercises: WorkoutExerciseDetails[] = [];

    for (const exercise of workoutExercises.sort(
      (a, b) => a.sortOrder - b.sortOrder,
    )) {
      if (exercise.ownerId !== userId) {
        throw new Error(
          'Нарушена целостность упражнения тренировки.',
        );
      }

      const [plannedSets, actualSets] =
        await Promise.all([
          db.plannedSets
            .where('workoutExerciseId')
            .equals(exercise.id)
            .toArray(),

          db.actualSets
            .where('workoutExerciseId')
            .equals(exercise.id)
            .toArray(),
        ]);

      if (
        [...plannedSets, ...actualSets].some(
          set => set.ownerId !== userId,
        )
      ) {
        throw new Error(
          'Нарушена целостность подходов тренировки.',
        );
      }

      exercises.push({
        exercise,

        plannedSets: plannedSets.sort(
          (a, b) => a.setNumber - b.setNumber,
        ),

        actualSets: actualSets.sort(
          (a, b) => a.setNumber - b.setNumber,
        ),
      });
    }

    blocks.push({
      block,
      exercises,
    });
  }

  const replacements =
    await db.exerciseReplacements
      .where('workoutId')
      .equals(workout.id)
      .toArray();

  if (
    replacements.some(
      replacement => replacement.ownerId !== userId,
    )
  ) {
    throw new Error(
      'Нарушена целостность замен упражнений.',
    );
  }

  return {
    workout,
    blocks,
    replacements,
    progress: calculateWorkoutProgress(blocks),
  };
}

export async function readWorkoutById(
  userId: UUID,
  workoutId: UUID,
): Promise<WorkoutDetails | undefined> {
  return db.transaction(
    'r',
    getWorkoutReadTables(),
    async () => {
      const workout = await db.workouts.get(workoutId);

      if (!workout || workout.ownerId !== userId) {
        return undefined;
      }

      return readWorkoutDetails(workout);
    },
  );
}

export function toWorkoutListItem(
  details: WorkoutDetails,
): WorkoutListItem {
  return {
    workout: details.workout,

    blockCount: details.blocks.length,

    exerciseCount: details.blocks.reduce(
      (total, block) =>
        total + block.exercises.length,
      0,
    ),

    progress: details.progress,
  };
}
