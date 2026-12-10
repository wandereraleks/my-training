import type { ActualSet } from './model';

import {
  ActualSetStatus,
  WorkoutExerciseStatus,
} from './types';

export function calculateWorkoutExerciseStatus(
  sets: ActualSet[],
  currentStatus: WorkoutExerciseStatus,
): WorkoutExerciseStatus {
  if (
    currentStatus === WorkoutExerciseStatus.EXCLUDED ||
    currentStatus === WorkoutExerciseStatus.REPLACED
  ) {
    return currentStatus;
  }

  if (sets.length === 0) {
    return WorkoutExerciseStatus.PENDING;
  }

  const pending = sets.filter(
    set => set.status === ActualSetStatus.PENDING,
  ).length;

  const completed = sets.filter(
    set => set.status === ActualSetStatus.COMPLETED,
  ).length;

  const skipped = sets.filter(
    set => set.status === ActualSetStatus.SKIPPED,
  ).length;

  if (pending === sets.length) {
    return WorkoutExerciseStatus.PENDING;
  }

  if (pending > 0) {
    return WorkoutExerciseStatus.IN_PROGRESS;
  }

  if (completed === sets.length) {
    return WorkoutExerciseStatus.COMPLETED;
  }

  if (skipped === sets.length) {
    return WorkoutExerciseStatus.SKIPPED;
  }

  return WorkoutExerciseStatus.PARTIAL;
}
