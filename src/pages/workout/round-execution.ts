import type {
  WorkoutStatus,
} from '../../entities/workout-types';

import type {
  WorkoutBlockDetails,
  WorkoutExerciseDetails,
} from '../../entities/workout/read-models';

import {
  ActualSetStatus,
  WorkoutExerciseStatus,
} from '../../entities/workout/types';

import {
  BlockType,
} from '../../entities/workout-template/types';

import {
  calculateRoundProgress,
} from '../../entities/workout/block-progress';

export function usesRoundExecution(
  item: WorkoutBlockDetails,
): boolean {
  return (
    item.block.blockType === BlockType.CIRCUIT ||
    item.block.blockType === BlockType.SUPERSET
  );
}

export function getRoundExercise(
  item: WorkoutExerciseDetails,
  roundNumber: number,
): WorkoutExerciseDetails {
  return {
    ...item,
    plannedSets: item.plannedSets.filter(
      set => set.roundNumber === roundNumber,
    ),
    actualSets: item.actualSets.filter(
      set => set.roundNumber === roundNumber,
    ),
  };
}

export function hasPendingSets(
  item: WorkoutExerciseDetails,
): boolean {
  if (
    item.exercise.status ===
      WorkoutExerciseStatus.EXCLUDED ||
    item.exercise.status ===
      WorkoutExerciseStatus.REPLACED
  ) {
    return false;
  }

  return item.actualSets.some(
    set => set.status === ActualSetStatus.PENDING,
  );
}

export function getInitialRound(
  item: WorkoutBlockDetails,
): number {
  for (
    let round = 1;
    round <= item.block.rounds;
    round += 1
  ) {
    if (
      item.exercises.some(exercise =>
        hasPendingSets(
          getRoundExercise(exercise, round),
        ),
      )
    ) {
      return round;
    }
  }

  return 1;
}

export function findNextRound(
  item: WorkoutBlockDetails,
  currentRound: number,
): number | null {
  for (
    let round = currentRound + 1;
    round <= item.block.rounds;
    round += 1
  ) {
    const progress = calculateRoundProgress(
      item,
      round,
    );

    if (
      !progress.isProcessed &&
      item.exercises.some(exercise =>
        hasPendingSets(
          getRoundExercise(exercise, round),
        ),
      )
    ) {
      return round;
    }
  }

  return null;
}

export function hasUnassignedSets(
  item: WorkoutBlockDetails,
): boolean {
  return item.exercises.some(exercise =>
    [...exercise.plannedSets, ...exercise.actualSets]
      .some(set =>
        set.roundNumber === null ||
        set.roundNumber < 1 ||
        set.roundNumber > item.block.rounds,
      ),
  );
}

export function isExerciseVisible(
  item: WorkoutExerciseDetails,
  workoutStatus: WorkoutStatus,
): boolean {
  return (
    workoutStatus !== 'IN_PROGRESS' ||
    item.exercise.status !== WorkoutExerciseStatus.EXCLUDED
  );
}
