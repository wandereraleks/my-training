import { db } from '../database';

import type { UUID } from '../../entities/base';

import type {
  WorkoutBlock,
} from '../../entities/workout/model';

import {
  WorkoutBlockStatus,
} from '../../entities/workout/types';

import {
  BlockType,
} from '../../entities/workout-template/types';

import { now } from '../../shared/lib/entity';

import {
  assertWorkoutIsEditable,
} from './actual-set-context';

export async function setWorkoutBlockStatus(
  userId: UUID,
  blockId: UUID,
  targetStatus: WorkoutBlockStatus,
): Promise<WorkoutBlock> {
  if (
    !Object.values(WorkoutBlockStatus)
      .includes(targetStatus)
  ) {
    throw new Error(
      'Некорректный статус блока.',
    );
  }

  return db.transaction(
    'rw',
    [
      db.workouts,
      db.workoutBlocks,
      db.workoutExercises,
    ],
    async () => {
      const block =
        await db.workoutBlocks.get(blockId);

      if (!block || block.ownerId !== userId) {
        throw new Error('Блок не найден.');
      }

      const workout =
        await db.workouts.get(block.workoutId);

      if (
        !workout ||
        workout.ownerId !== userId
      ) {
        throw new Error('Тренировка не найдена.');
      }

      assertWorkoutIsEditable(workout);

      if (
        block.blockType !== BlockType.STRETCHING ||
        block.status === null ||
        block.status === undefined
      ) {
        throw new Error(
          'Блок не поддерживает самостоятельное выполнение.',
        );
      }

      const exerciseCount =
        await db.workoutExercises
          .where('workoutBlockId')
          .equals(block.id)
          .count();

      if (exerciseCount > 0) {
        throw new Error(
          'Выполнение блока определяется его упражнениями.',
        );
      }

      if (block.status === targetStatus) {
        return block;
      }

      if (
        block.status !== WorkoutBlockStatus.PENDING &&
        targetStatus !== WorkoutBlockStatus.PENDING
      ) {
        throw new Error(
          'Сначала отмените текущую отметку.',
        );
      }

      const timestamp = now();

      const updated: WorkoutBlock = {
        ...block,
        status: targetStatus,

        completedAt:
          targetStatus === WorkoutBlockStatus.COMPLETED
            ? timestamp
            : null,

        updatedAt: timestamp,
        updatedBy: userId,
      };

      await db.workoutBlocks.put(updated);

      await db.workouts.update(workout.id, {
        updatedAt: timestamp,
        updatedBy: userId,
      });

      return updated;
    },
  );
}
