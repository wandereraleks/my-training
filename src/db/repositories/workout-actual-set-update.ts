import {
  resolveCardioUpdate,
} from '../../entities/workout/cardio-update';

import {
  supportsAutoDistance,
} from '../../entities/workout/cardio-availability';

import { db } from '../database';

import type {
  UUID,
} from '../../entities/base';

import type {
  ActualSet,
} from '../../entities/workout/model';

import type {
  UpdateActualSetInput,
} from '../../entities/workout/inputs';

import {
  ActualSetStatus,
  WorkoutExerciseStatus,
} from '../../entities/workout/types';

import {
  assertValidActualSetValues,
  assertValidActualSetCompletion,
} from '../../entities/workout/actual-set.validation';

import {
  ACTUAL_SET_FIELDS,
  sanitizeActualSetUpdate,
  assertCompatibleActualSetFields,
} from '../../entities/workout/actual-set-fields';

import {
  now,
} from '../../shared/lib/entity';

import {
  getWorkoutReadTables,
} from './workout-read';

import {
  getActualSetContext,
  assertWorkoutIsEditable,
} from './actual-set-context';

export async function updateActualSet(
  userId: UUID,
  actualSetId: UUID,
  input: UpdateActualSetInput,
): Promise<ActualSet> {
  const {
    distanceMode,
    ...numericInput
  } = input;

  const patch = sanitizeActualSetUpdate(
    numericInput,
  );

  assertValidActualSetValues(patch);

  return db.transaction(
    'rw',
    getWorkoutReadTables(),
    async () => {
      const {
        set,
        exercise,
        block,
        workout,
      } = await getActualSetContext(
        userId,
        actualSetId,
      );

      assertWorkoutIsEditable(workout);

      if (
        exercise.status ===
          WorkoutExerciseStatus.EXCLUDED ||
        exercise.status ===
          WorkoutExerciseStatus.REPLACED ||
        exercise.status ===
          WorkoutExerciseStatus.SKIPPED
      ) {
        throw new Error(
          'Изменение подходов этого упражнения недоступно.',
        );
      }

      if (set.status === ActualSetStatus.SKIPPED) {
        throw new Error(
          'Сначала отмените пропуск подхода.',
        );
      }

      assertCompatibleActualSetFields(
        patch,
        {
          exercise: exercise.exerciseSnapshot,
          setup: exercise.setupSnapshot,
          blockType: block.blockType,
          rounds: block.rounds,
        },
        set.intervalPhase,
      );

      const context = {
        exercise: exercise.exerciseSnapshot,
        setup: exercise.setupSnapshot,
        blockType: block.blockType,
        rounds: block.rounds,
      };

      const resolvedPatch = resolveCardioUpdate(
        set,
        {
          ...patch,
          distanceMode,
        },
        supportsAutoDistance(
          context,
          set.intervalPhase,
        ),
      );

      const {
        distanceMode: resolvedMode,
        ...resolvedValues
      } = resolvedPatch;

      assertCompatibleActualSetFields(
        resolvedValues,
        context,
        set.intervalPhase,
      );

      const updated: ActualSet = {
        ...set,
        ...resolvedValues,
        ...(resolvedMode !== undefined
          ? { distanceMode: resolvedMode }
          : {}),
      };

      assertValidActualSetValues(updated);

      if (
        set.status === ActualSetStatus.COMPLETED
      ) {
        assertValidActualSetCompletion(
          updated,
          exercise.exerciseSnapshot,
        );
      }

      const hasChanges =
        updated.distanceMode !== set.distanceMode ||
        ACTUAL_SET_FIELDS.some(
          field => updated[field] !== set[field],
        );

      if (!hasChanges) {
        return set;
      }

      const timestamp = now();

      updated.updatedAt = timestamp;
      updated.updatedBy = userId;

      await db.actualSets.put(updated);

      await db.workouts.update(workout.id, {
        updatedAt: timestamp,
        updatedBy: userId,
      });

      return updated;
    },
  );
}
