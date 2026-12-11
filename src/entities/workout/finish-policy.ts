import {
  WorkoutStatus,
} from '../workout-types';

import {
  ActualSetStatus,
  WorkoutExerciseStatus,
} from './types';

import type {
  WorkoutDetails,
} from './read-models';

export interface WorkoutFinishAssessment {
  finalStatus:
    | typeof WorkoutStatus.COMPLETED
    | typeof WorkoutStatus.PARTIAL;

  plannedItemCount: number;
  completedPlannedItemCount: number;
  unfinishedPlannedItemCount: number;
  pendingExtraSetCount: number;
  requiresConfirmation: boolean;
}

export function assessWorkoutFinish(
  details: WorkoutDetails,
): WorkoutFinishAssessment {
  const { progress, blocks } = details;

  const unfinishedPlannedItemCount = Math.max(
    0,
    progress.plannedItemCount -
      progress.completedPlannedItemCount,
  );

  const pendingExtraSetCount = blocks
    .flatMap(block => block.exercises)
    .filter(({ exercise }) =>
      exercise.status !== WorkoutExerciseStatus.EXCLUDED &&
      exercise.status !== WorkoutExerciseStatus.REPLACED,
    )
    .flatMap(({ actualSets }) => actualSets)
    .filter(set =>
      set.plannedSetId === null &&
      set.status === ActualSetStatus.PENDING,
    ).length;

  const isPlanCompleted =
    progress.plannedItemCount > 0 &&
    unfinishedPlannedItemCount === 0;

  const finalStatus = isPlanCompleted
    ? WorkoutStatus.COMPLETED
    : WorkoutStatus.PARTIAL;

  return {
    finalStatus,
    plannedItemCount: progress.plannedItemCount,
    completedPlannedItemCount:
      progress.completedPlannedItemCount,
    unfinishedPlannedItemCount,
    pendingExtraSetCount,

    requiresConfirmation:
      finalStatus === WorkoutStatus.PARTIAL ||
      pendingExtraSetCount > 0,
  };
}


export function isSameAssessment(
  a: WorkoutFinishAssessment,
  b: WorkoutFinishAssessment,
): boolean {
  return (
    a.finalStatus === b.finalStatus &&
    a.plannedItemCount === b.plannedItemCount &&
    a.completedPlannedItemCount ===
      b.completedPlannedItemCount &&
    a.unfinishedPlannedItemCount ===
      b.unfinishedPlannedItemCount &&
    a.pendingExtraSetCount === b.pendingExtraSetCount &&
    a.requiresConfirmation === b.requiresConfirmation
  );
}
