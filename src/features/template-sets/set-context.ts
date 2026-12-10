
import type {
  TemplateExerciseInput,
} from '../../entities/workout-template/inputs';

import type {
  ExerciseSnapshot,
  SetupSnapshot,
} from '../../entities/workout-template/snapshots';

import type {
  BlockType,
} from '../../entities/workout-template/types';

import type {
  TemplateExerciseLibraryItem,
} from '../template-exercises/library.types';

import type { SetContext } from './types';

export type SetContextInput = {
  exercise: TemplateExerciseInput;
  blockType: BlockType;
  rounds: number;
  libraryItem?: TemplateExerciseLibraryItem;
  savedExerciseSnapshot?: ExerciseSnapshot;
  savedSetupSnapshot?: SetupSnapshot | null;
};

export function resolveSetContext({
  exercise,
  blockType,
  rounds,
  libraryItem,
  savedExerciseSnapshot,
  savedSetupSnapshot,
}: SetContextInput): SetContext | null {
  const libraryExercise =
    libraryItem?.exercise;

  const exerciseSnapshot: ExerciseSnapshot | undefined =
    (
      !exercise.refreshExerciseSnapshot
        ? savedExerciseSnapshot
        : undefined
    ) ??
    (
      libraryExercise
        ? {
            name: libraryExercise.name,
            activityType: libraryExercise.activityType,
            loadType: libraryExercise.loadType,
            weightMode: libraryExercise.weightMode,
            isUnilateral: libraryExercise.isUnilateral,
            defaultRestSec: libraryExercise.defaultRestSec,
            progressionEnabled:
              libraryExercise.progressionEnabled,
            weightIncrementKg:
              libraryExercise.weightIncrementKg,
          }
        : undefined
    );

  if (!exerciseSnapshot) {
    return null;
  }

  let setupSnapshot: SetupSnapshot | null = null;

  if (exercise.setupId !== null) {
    if (
      savedSetupSnapshot &&
      !exercise.refreshSetupSnapshot
    ) {
      setupSnapshot = savedSetupSnapshot;
    } else {
      const setup = libraryItem?.setups.find(
        item =>
          item.id === exercise.setupId &&
          item.exerciseId === exercise.exerciseId,
      );

      if (!setup) {
        return null;
      }

      setupSnapshot = {
        name: setup.name,
        equipmentId: setup.equipmentId,
        equipmentName: null,
        manufacturer: setup.manufacturer ?? null,
        model: setup.model ?? null,
        parameters: setup.parameters.map(
          parameter => ({ ...parameter }),
        ),
        instructions: setup.instructions,
        notes: setup.notes,
        barWeightKg: setup.barWeightKg,
      };
    }
  }

  return {
    exercise: exerciseSnapshot,
    setup: setupSnapshot,
    blockType,
    rounds,
  };
}
