import type {
  PlannedSet,
} from './model';

import type {
  WorkoutExerciseDetails,
} from './read-models';

export function getLinkedPlannedSets(
  item: WorkoutExerciseDetails,
  blockExercises: WorkoutExerciseDetails[],
): PlannedSet[] {
  const result = new Map(
    item.plannedSets.map(set => [set.id, set]),
  );

  const linkedIds = new Set(
    item.actualSets.flatMap(set =>
      set.plannedSetId !== null
        ? [set.plannedSetId]
        : [],
    ),
  );

  for (const entry of blockExercises) {
    for (const set of entry.plannedSets) {
      if (linkedIds.has(set.id)) {
        result.set(set.id, set);
      }
    }
  }

  return Array.from(result.values()).sort(
    (a, b) => a.setNumber - b.setNumber,
  );
}
