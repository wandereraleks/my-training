import type { UUID } from '../../entities/base';

import type {
  WorkoutBlockDetails,
} from '../../entities/workout/read-models';

import {
  WorkoutExerciseStatus,
} from '../../entities/workout/types';

export function canAutoCollapse(
  status: WorkoutExerciseStatus,
): boolean {
  return (
    status === WorkoutExerciseStatus.COMPLETED ||
    status === WorkoutExerciseStatus.SKIPPED
  );
}

export function canAutoExpand(
  status: WorkoutExerciseStatus,
): boolean {
  return (
    status === WorkoutExerciseStatus.PENDING ||
    status === WorkoutExerciseStatus.IN_PROGRESS ||
    status === WorkoutExerciseStatus.PARTIAL
  );
}

export function getExerciseStatuses(
  blocks: WorkoutBlockDetails[],
): Map<UUID, WorkoutExerciseStatus> {
  return new Map(
    blocks.flatMap(block =>
      block.exercises.map(item => [
        item.exercise.id,
        item.exercise.status,
      ] as const),
    ),
  );
}

export function findNextExerciseId(
  blocks: WorkoutBlockDetails[],
  currentExerciseId: UUID,
): UUID | null {
  const exercises = blocks.flatMap(
    block => block.exercises,
  );

  const currentIndex = exercises.findIndex(
    item => item.exercise.id === currentExerciseId,
  );

  if (currentIndex === -1) {
    return null;
  }

  return exercises
    .slice(currentIndex + 1)
    .find(item =>
      canAutoExpand(item.exercise.status),
    )?.exercise.id ?? null;
}
