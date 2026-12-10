import {
  initializeCardioDistance,
} from '../../entities/workout/cardio-initialization';

import { db } from '../database';

import type { UUID } from '../../entities/base';

import type {
  ActualSet,
} from '../../entities/workout/model';

import type {
  AddActualSetInput,
} from '../../entities/workout/inputs';

import {
  ActualSetStatus,
  WorkoutExerciseStatus,
} from '../../entities/workout/types';

import {
  ExerciseSide,
  SetType,
  IntervalPhase,
} from '../../entities/workout-template/types';

import {
  createOwnedEntity,
  now,
} from '../../shared/lib/entity';

import {
  assertValidActualSetValues,
} from '../../entities/workout/actual-set.validation';

import {
  assertCompatibleActualSetFields,
} from '../../entities/workout/actual-set-fields';

import {
  calculateWorkoutExerciseStatus,
} from '../../entities/workout/exercise-status';

import {
  isRoundBlock,
} from '../../features/template-blocks/block.config';

import {
  getWorkoutReadTables,
} from './workout-read';

import {
  getActualSetContext,
  assertWorkoutIsEditable,
} from './actual-set-context';

export async function addExtraActualSet(
  userId: UUID,
  input: AddActualSetInput,
): Promise<ActualSet> {
  return db.transaction(
    'rw',
    getWorkoutReadTables(),
    async () => {
      const exercise = await db.workoutExercises.get(
        input.workoutExerciseId,
      );

      if (!exercise || exercise.ownerId !== userId) {
        throw new Error('Упражнение не найдено.');
      }

      if (
        exercise.status === WorkoutExerciseStatus.EXCLUDED ||
        exercise.status === WorkoutExerciseStatus.REPLACED ||
        exercise.status === WorkoutExerciseStatus.SKIPPED
      ) {
        throw new Error(
          'Добавление подходов недоступно.',
        );
      }

      const block = await db.workoutBlocks.get(
        exercise.workoutBlockId,
      );

      if (!block || block.ownerId !== userId) {
        throw new Error('Блок не найден.');
      }

      const workout = await db.workouts.get(
        block.workoutId,
      );

      if (!workout || workout.ownerId !== userId) {
        throw new Error('Тренировка не найдена.');
      }

      assertWorkoutIsEditable(workout);

      if (
        !Object.values(SetType).includes(input.setType)
      ) {
        throw new Error('Некорректный тип подхода.');
      }

      if (exercise.exerciseSnapshot.isUnilateral) {
        if (
          input.side !== ExerciseSide.LEFT &&
          input.side !== ExerciseSide.RIGHT
        ) {
          throw new Error(
            'Укажите левую или правую сторону.',
          );
        }
      } else if (input.side !== ExerciseSide.BOTH) {
        throw new Error(
          'Для упражнения не предусмотрено разделение сторон.',
        );
      }

      if (isRoundBlock(block.blockType)) {
        if (
          input.roundNumber === null ||
          !Number.isInteger(input.roundNumber) ||
          input.roundNumber < 1 ||
          input.roundNumber > block.rounds
        ) {
          throw new Error('Некорректный номер раунда.');
        }
      } else if (input.roundNumber !== null) {
        throw new Error(
          'Для этого блока раунды не предусмотрены.',
        );
      }

      if (block.blockType === 'INTERVAL') {
        if (
          input.intervalPhase !== IntervalPhase.WORK &&
          input.intervalPhase !== IntervalPhase.RECOVERY
        ) {
          throw new Error('Укажите фазу интервала.');
        }
      } else if (input.intervalPhase !== null) {
        throw new Error(
          'Фаза доступна только в интервальном блоке.',
        );
      }

      if (input.pairNumber !== null) {
        throw new Error(
          'Внеплановый подход создаётся независимо от пары.',
        );
      }

      const existing = await db.actualSets
        .where('workoutExerciseId')
        .equals(exercise.id)
        .toArray();

      if (existing.some(set => set.ownerId !== userId)) {
        throw new Error(
          'Нарушена принадлежность подходов.',
        );
      }

      const planned = await db.plannedSets
        .where('workoutExerciseId')
        .equals(exercise.id)
        .toArray();

      if (planned.some(set => set.ownerId !== userId)) {
        throw new Error(
          'Нарушена принадлежность плановых подходов.',
        );
      }

      const previous = existing
        .filter(set =>
          set.side === input.side &&
          set.roundNumber === input.roundNumber &&
          set.intervalPhase === input.intervalPhase &&
          set.setType === input.setType &&
          set.status !== ActualSetStatus.SKIPPED
        )
        .sort((a, b) => b.setNumber - a.setNumber)[0];

      const values = {
        actualWeightKg:
          input.actualWeightKg !== undefined
            ? input.actualWeightKg
            : previous?.actualWeightKg ?? null,

        weightUnitCount:
          input.weightUnitCount !== undefined
            ? input.weightUnitCount
            : previous?.weightUnitCount ?? null,

        actualReps:
          input.actualReps !== undefined
            ? input.actualReps
            : previous?.actualReps ?? null,

        actualDurationSec:
          input.actualDurationSec !== undefined
            ? input.actualDurationSec
            : previous?.actualDurationSec ?? null,

        actualDistanceM:
          input.actualDistanceM !== undefined
            ? input.actualDistanceM
            : previous?.actualDistanceM ?? null,

        actualSpeedKmh:
          input.actualSpeedKmh !== undefined
            ? input.actualSpeedKmh
            : previous?.actualSpeedKmh ?? null,

        actualInclinePct:
          input.actualInclinePct !== undefined
            ? input.actualInclinePct
            : previous?.actualInclinePct ?? null,
      };

      assertValidActualSetValues(values);

      assertCompatibleActualSetFields(
        values,
        {
          exercise: exercise.exerciseSnapshot,
          setup: exercise.setupSnapshot,
          blockType: block.blockType,
          rounds: block.rounds,
        },
        input.intervalPhase,
      );

      const setNumber = Math.max(
        0,
        ...existing.map(set => set.setNumber),
        ...planned.map(set => set.setNumber),
      ) + 1;

      const draft: ActualSet = {
        ...createOwnedEntity(userId),

        workoutExerciseId: exercise.id,
        plannedSetId: null,

        setNumber,
        roundNumber: input.roundNumber,
        pairNumber: null,

        setType: input.setType,
        side: input.side,
        intervalPhase: input.intervalPhase,

        ...values,

        status: ActualSetStatus.PENDING,
        completedAt: null,
      };

      const created = initializeCardioDistance(
        draft,
        {
          exercise: exercise.exerciseSnapshot,
          setup: exercise.setupSnapshot,
          blockType: block.blockType,
          rounds: block.rounds,
        },
        previous,
        input.actualDistanceM !== undefined,
      );

      assertValidActualSetValues(created);

      await db.actualSets.add(created);

      const timestamp = now();

      await db.workoutExercises.update(exercise.id, {
        status: calculateWorkoutExerciseStatus(
          [...existing, created],
          exercise.status,
        ),
        updatedAt: timestamp,
        updatedBy: userId,
      });

      await db.workouts.update(workout.id, {
        updatedAt: timestamp,
        updatedBy: userId,
      });

      return created;
    },
  );
}

export async function removeExtraActualSet(
  userId: UUID,
  actualSetId: UUID,
): Promise<void> {
  return db.transaction(
    'rw',
    getWorkoutReadTables(),
    async () => {
      const {
        set,
        exercise,
        workout,
      } = await getActualSetContext(
        userId,
        actualSetId,
      );

      assertWorkoutIsEditable(workout);

      if (
        exercise.status === WorkoutExerciseStatus.EXCLUDED ||
        exercise.status === WorkoutExerciseStatus.REPLACED
      ) {
        throw new Error(
          'Изменение упражнения недоступно.',
        );
      }

      if (set.plannedSetId !== null) {
        throw new Error(
          'Плановый подход нельзя удалить. Его можно пропустить.',
        );
      }

      const remaining = (
        await db.actualSets
          .where('workoutExerciseId')
          .equals(exercise.id)
          .toArray()
      ).filter(item => item.id !== set.id);

      if (remaining.some(item => item.ownerId !== userId)) {
        throw new Error(
          'Нарушена принадлежность подходов.',
        );
      }

      await db.actualSets.delete(set.id);

      const timestamp = now();

      await db.workoutExercises.update(exercise.id, {
        status: calculateWorkoutExerciseStatus(
          remaining,
          exercise.status,
        ),
        updatedAt: timestamp,
        updatedBy: userId,
      });

      await db.workouts.update(workout.id, {
        updatedAt: timestamp,
        updatedBy: userId,
      });
    },
  );
}
