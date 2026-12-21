
import type {
  WorkoutTemplateDetails,
} from '../../entities/workout-template/read-models';

function getComparableContent(
  details: WorkoutTemplateDetails,
) {
  return {
    name: details.version.name,
    workoutType: details.version.workoutType,
    description: details.version.description,

    blocks: details.blocks.map(({ block, exercises }) => ({
      name: block.name,
      blockType: block.blockType,
      rounds: block.rounds,

      exercises: exercises.map(({ exercise, sets }) => ({
        logicalId: exercise.logicalId,
        exerciseId: exercise.exerciseId,
        setupId: exercise.setupId,
        exerciseSnapshot: {
          ...exercise.exerciseSnapshot,
          defaultRestSec: 0,
        },
        setupSnapshot: exercise.setupSnapshot,
        notes: exercise.notes,

        sets: sets.map(set => ({
          roundNumber: set.roundNumber,
          pairNumber: set.pairNumber,
          setType: set.setType,
          side: set.side,
          intervalPhase: set.intervalPhase,
          plannedWeightKg: set.plannedWeightKg,
          weightUnitCount: set.weightUnitCount,
          repsMin: set.repsMin,
          repsMax: set.repsMax,
          durationSec: set.durationSec,
          distanceM: set.distanceM,
          speedKmh: set.speedKmh,
          inclinePct: set.inclinePct,
        })),
      })),
    })),
  };
}

function normalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(normalize);
  }

  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, item]) => [
          key,
          normalize(item),
        ]),
    );
  }

  return value;
}

export function areTemplateVersionsEqual(
  first: WorkoutTemplateDetails,
  second: WorkoutTemplateDetails,
): boolean {
  return (
    JSON.stringify(
      normalize(getComparableContent(first)),
    ) ===
    JSON.stringify(
      normalize(getComparableContent(second)),
    )
  );
}
