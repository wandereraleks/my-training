
import type {
  Exercise,
  Equipment,
} from '../exercise/model';

import type {
  ExerciseSetup,
} from '../exercise/setup';

import type {
  ExerciseSnapshot,
  SetupSnapshot,
} from './snapshots';

export function createExerciseSnapshot(
  exercise: Exercise,
): ExerciseSnapshot {
  return {
    name: exercise.name,
    activityType: exercise.activityType,
    loadType: exercise.loadType,
    weightMode: exercise.weightMode,
    isUnilateral: exercise.isUnilateral,
    defaultRestSec: exercise.defaultRestSec,
    progressionEnabled: exercise.progressionEnabled,
    weightIncrementKg: exercise.weightIncrementKg,
  };
}

export function createSetupSnapshot(
  setup: ExerciseSetup,
  equipment: Equipment | null,
): SetupSnapshot {
  return {
    name: setup.name,
    equipmentId: setup.equipmentId,
    equipmentName: equipment?.name ?? null,
    manufacturer: setup.manufacturer ?? null,
    model: setup.model ?? null,
    parameters: setup.parameters.map((parameter) => ({
      ...parameter,
    })),
    instructions: setup.instructions,
    notes: setup.notes,
    barWeightKg: setup.barWeightKg,
  };
}
