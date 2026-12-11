import type {
  WorkoutDetails,
} from '../../entities/workout/read-models';

import {
  workoutSaveRegistry,
} from './workout-save-registry';

import {
  actualSetOperationQueue,
} from './operation-queue';

export async function flushWorkout(
  details: WorkoutDetails,
): Promise<void> {
  await workoutSaveRegistry.flushAll();

  const exercises = details.blocks.flatMap(
    block => block.exercises,
  );

  await Promise.all(
    exercises.flatMap(({ exercise, actualSets }) => [
      actualSetOperationQueue.drain(exercise.id),

      ...actualSets.map(set =>
        actualSetOperationQueue.drain(set.id),
      ),
    ]),
  );

  await workoutSaveRegistry.flushAll();
}
