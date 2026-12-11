import {
  ActualSetStatus,
  WorkoutBlockStatus,
  WorkoutExerciseStatus,
} from '../../entities/workout/types';

import {
  BlockType,
} from '../../entities/workout-template/types';

import type {
  WorkoutBlockDetails,
  WorkoutProgress,
} from '../../entities/workout/read-models';

export function calculateWorkoutProgress(
  blocks: WorkoutBlockDetails[],
): WorkoutProgress {
  const exercises = blocks.flatMap(
    ({ exercises }) => exercises,
  );

  const plannedSets = exercises.flatMap(
    ({ plannedSets }) => plannedSets,
  );

  const actualSets = exercises
    .filter(
      ({ exercise }) =>
        exercise.status !== WorkoutExerciseStatus.REPLACED,
    )
    .flatMap(
      ({ actualSets }) => actualSets,
    );

  const plannedSetIds = new Set(
    plannedSets.map(({ id }) => id),
  );

  const completedSets = actualSets.filter(
    ({ status }) =>
      status === ActualSetStatus.COMPLETED,
  );

  const completedPlannedSetIds = new Set(
    completedSets.flatMap(({ plannedSetId }) =>
      plannedSetId !== null &&
      plannedSetIds.has(plannedSetId)
        ? [plannedSetId]
        : [],
    ),
  );

  const plannedSetCount = plannedSets.length;

  const completedPlannedSetCount =
    completedPlannedSetIds.size;

  const standaloneBlocks = blocks.filter(
    ({ block, exercises }) =>
      block.blockType === BlockType.STRETCHING &&
      exercises.length === 0 &&
      block.status != null,
  );

  const standaloneBlockCount =
    standaloneBlocks.length;

  const completedStandaloneBlockCount =
    standaloneBlocks.filter(
      ({ block }) =>
        block.status === WorkoutBlockStatus.COMPLETED,
    ).length;

  const skippedStandaloneBlockCount =
    standaloneBlocks.filter(
      ({ block }) =>
        block.status === WorkoutBlockStatus.SKIPPED,
    ).length;

  const plannedItemCount =
    plannedSetCount +
    standaloneBlockCount;

  const completedPlannedItemCount =
    completedPlannedSetCount +
    completedStandaloneBlockCount;

  return {
    plannedSetCount,
    completedPlannedSetCount,

    actualSetCount: actualSets.length,

    completedActualSetCount: completedSets.length,

    skippedActualSetCount: actualSets.filter(
      ({ status }) =>
        status === ActualSetStatus.SKIPPED,
    ).length,

    extraCompletedSetCount: completedSets.filter(
      ({ plannedSetId }) => plannedSetId === null,
    ).length,

    standaloneBlockCount,
    completedStandaloneBlockCount,
    skippedStandaloneBlockCount,

    plannedItemCount,
    completedPlannedItemCount,

    completionPercent:
      plannedItemCount === 0
        ? 0
        : Math.floor(
            completedPlannedItemCount /
              plannedItemCount *
              100,
          ),
  };
}
