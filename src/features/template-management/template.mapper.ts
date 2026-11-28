
import { WorkoutType } from '../../entities/workout-types';

import type {
  WorkoutTemplateInput,
} from '../../entities/workout-template/inputs';

import type {
  WorkoutTemplateDetails,
} from '../../entities/workout-template/read-models';

export function createEmptyTemplateInput(): WorkoutTemplateInput {
  return {
    name: '',
    workoutType: WorkoutType.FULL_BODY,
    description: '',
    blocks: [],
  };
}

export function toTemplateInput(
  details: WorkoutTemplateDetails,
): WorkoutTemplateInput {
  return {
    name: details.version.name,
    workoutType: details.version.workoutType,
    description: details.version.description,

    blocks: details.blocks.map(({ block, exercises }) => ({
      name: block.name,
      blockType: block.blockType,
      rounds: block.rounds,
      restBetweenExercisesSec: block.restBetweenExercisesSec,
      restBetweenRoundsSec: block.restBetweenRoundsSec,
      restAfterBlockSec: block.restAfterBlockSec,

      exercises: exercises.map(({ exercise, sets }) => ({
        sourceTemplateExerciseId: exercise.id,
        exerciseId: exercise.exerciseId,
        setupId: exercise.setupId,
        restOverrideSec: exercise.restOverrideSec,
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
          restOverrideSec: set.restOverrideSec,
        })),
      })),
    })),
  };
}
