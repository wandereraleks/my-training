import { ActualSetStatus } from '../../entities/workout/types';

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

  const actualSets = exercises.flatMap(
    ({ actualSets }) => actualSets,
  );

  const plannedSetIds = new Set(
    plannedSets.map(({ id }) => id),
  );

  const completedSets = actualSets.filter(
    ({ status }) => status === ActualSetStatus.COMPLETED,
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

  return {
    plannedSetCount,
    completedPlannedSetCount,

    actualSetCount: actualSets.length,

    completedActualSetCount: completedSets.length,

    skippedActualSetCount: actualSets.filter(
      ({ status }) => status === ActualSetStatus.SKIPPED,
    ).length,

    extraCompletedSetCount: completedSets.filter(
      ({ plannedSetId }) => plannedSetId === null,
    ).length,

    completionPercent:
      plannedSetCount === 0
        ? 0
        : Math.round(
            completedPlannedSetCount /
              plannedSetCount *
              100,
          ),
  };
}
