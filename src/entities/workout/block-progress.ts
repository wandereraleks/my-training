import type {
  WorkoutBlockDetails,
  WorkoutExerciseDetails,
} from './read-models';

import {
  ActualSetStatus,
  WorkoutBlockStatus,
  WorkoutExerciseStatus,
} from './types';

import {
  BlockType,
} from '../workout-template/types';

export interface BlockProgress {
  plannedSetCount: number;
  completedPlannedSetCount: number;

  actualSetCount: number;
  completedActualSetCount: number;
  skippedActualSetCount: number;
  pendingActualSetCount: number;

  extraSetCount: number;
  extraCompletedSetCount: number;

  plannedItemCount: number;
  completedPlannedItemCount: number;

  completionPercent: number;
  isProcessed: boolean;
}

export interface RoundProgress extends BlockProgress {
  roundNumber: number;
}

function calculatePercent(
  completed: number,
  total: number,
): number {
  return total > 0
    ? Math.floor((completed / total) * 100)
    : 0;
}

function isInactiveExercise(
  item: WorkoutExerciseDetails,
): boolean {
  return (
    item.exercise.status ===
      WorkoutExerciseStatus.EXCLUDED ||
    item.exercise.status ===
      WorkoutExerciseStatus.REPLACED
  );
}

function calculateProgress(
  exercises: WorkoutExerciseDetails[],
  roundNumber?: number,
): BlockProgress {
  const plannedSets = exercises.flatMap(
    item => item.plannedSets,
  ).filter(
    set =>
      roundNumber === undefined ||
      set.roundNumber === roundNumber,
  );

  const actualSets = exercises
    .filter(
      item =>
        item.exercise.status !==
          WorkoutExerciseStatus.REPLACED,
    )
    .flatMap(
      item => item.actualSets,
    ).filter(
    set =>
      roundNumber === undefined ||
      set.roundNumber === roundNumber,
  );

  const actionableSets = exercises
    .filter(item => !isInactiveExercise(item))
    .flatMap(item => item.actualSets)
    .filter(
      set =>
        roundNumber === undefined ||
        set.roundNumber === roundNumber,
    );

  const plannedIds = new Set(
    plannedSets.map(set => set.id),
  );

  const completedSets = actualSets.filter(
    set => set.status === ActualSetStatus.COMPLETED,
  );

  const completedPlannedIds = new Set(
    completedSets.flatMap(set =>
      set.plannedSetId !== null &&
      plannedIds.has(set.plannedSetId)
        ? [set.plannedSetId]
        : [],
    ),
  );

  const skippedSets = actualSets.filter(
    set => set.status === ActualSetStatus.SKIPPED,
  );

  const pendingSets = actionableSets.filter(
    set => set.status === ActualSetStatus.PENDING,
  );

  const extraSets = actualSets.filter(
    set => set.plannedSetId === null,
  );

  const completedPlannedSetCount =
    completedPlannedIds.size;

  return {
    plannedSetCount: plannedSets.length,
    completedPlannedSetCount,

    actualSetCount: actualSets.length,
    completedActualSetCount: completedSets.length,
    skippedActualSetCount: skippedSets.length,
    pendingActualSetCount: pendingSets.length,

    extraSetCount: extraSets.length,
    extraCompletedSetCount: extraSets.filter(
      set => set.status === ActualSetStatus.COMPLETED,
    ).length,

    plannedItemCount: plannedSets.length,
    completedPlannedItemCount:
      completedPlannedSetCount,

    completionPercent: calculatePercent(
      completedPlannedSetCount,
      plannedSets.length,
    ),

    isProcessed:
      (plannedSets.length > 0 ||
        actualSets.length > 0) &&
      pendingSets.length === 0,
  };
}

export function calculateBlockProgress(
  details: WorkoutBlockDetails,
): BlockProgress {
  const progress = calculateProgress(
    details.exercises,
  );

  const isStandaloneStretching =
    details.block.blockType === BlockType.STRETCHING &&
    details.exercises.length === 0 &&
    details.block.status !== null;

  if (!isStandaloneStretching) {
    return progress;
  }

  const isCompleted =
    details.block.status ===
    WorkoutBlockStatus.COMPLETED;

  const isSkipped =
    details.block.status ===
    WorkoutBlockStatus.SKIPPED;

  return {
    ...progress,
    plannedItemCount: 1,
    completedPlannedItemCount: isCompleted ? 1 : 0,
    completionPercent: isCompleted ? 100 : 0,
    isProcessed: isCompleted || isSkipped,
  };
}

export function calculateRoundProgress(
  details: WorkoutBlockDetails,
  roundNumber: number,
): RoundProgress {
  return {
    roundNumber,
    ...calculateProgress(
      details.exercises,
      roundNumber,
    ),
  };
}

export function calculateBlockRoundsProgress(
  details: WorkoutBlockDetails,
): RoundProgress[] {
  return Array.from(
    { length: details.block.rounds },
    (_, index) =>
      calculateRoundProgress(details, index + 1),
  );
}
