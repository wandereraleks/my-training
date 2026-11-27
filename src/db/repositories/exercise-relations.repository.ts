
import { db } from '../database';

import type { UUID } from '../../entities/base';

import type {
  ExerciseMuscle,
  ExerciseEquipment,
} from '../../entities/exercise/model';

import {
  MuscleRole,
} from '../../entities/exercise/types';

import {
  createOwnedEntity,
} from '../../shared/lib/entity';

export interface MuscleAssignment {
  muscleGroupId: UUID;
  role: MuscleRole;
}

export interface ExerciseRelations {
  muscles: ExerciseMuscle[];
  equipment: ExerciseEquipment[];
}

export interface ExerciseRelationsRepository {
  getRelations(
    userId: UUID,
    exerciseId: UUID,
  ): Promise<ExerciseRelations>;

  setRelations(
    userId: UUID,
    exerciseId: UUID,
    muscles: MuscleAssignment[],
    equipmentIds: UUID[],
  ): Promise<void>;
}

class LocalExerciseRelationsRepository
  implements ExerciseRelationsRepository
{
  async getRelations(
    userId: UUID,
    exerciseId: UUID,
  ): Promise<ExerciseRelations> {
    return db.transaction(
      'r',
      [
        db.exercises,
        db.exerciseMuscles,
        db.exerciseEquipment,
      ],
      async () => {
        await this.validateExercise(
          userId,
          exerciseId,
        );

        const muscles = await db.exerciseMuscles
          .where('exerciseId')
          .equals(exerciseId)
          .filter(
            (item) => item.ownerId === userId,
          )
          .toArray();

        const equipment =
          await db.exerciseEquipment
            .where('exerciseId')
            .equals(exerciseId)
            .filter(
              (item) => item.ownerId === userId,
            )
            .toArray();

        return { muscles, equipment };
      },
    );
  }

  async setRelations(
    userId: UUID,
    exerciseId: UUID,
    muscles: MuscleAssignment[],
    equipmentIds: UUID[],
  ): Promise<void> {
    await db.transaction(
      'rw',
      [
        db.exercises,
        db.muscleGroups,
        db.equipment,
        db.exerciseMuscles,
        db.exerciseEquipment,
      ],
      async () => {
        await this.validateExercise(
          userId,
          exerciseId,
        );

        const muscleIds = muscles.map(
          (item) => item.muscleGroupId,
        );

        if (
          new Set(muscleIds).size !==
          muscleIds.length
        ) {
          throw new Error(
            'Мышечные группы не должны повторяться',
          );
        }

        if (
          new Set(equipmentIds).size !==
          equipmentIds.length
        ) {
          throw new Error(
            'Оборудование не должно повторяться',
          );
        }

        for (const muscle of muscles) {
          if (
            muscle.role !== MuscleRole.PRIMARY &&
            muscle.role !== MuscleRole.SECONDARY
          ) {
            throw new Error(
              'Недопустимая роль мышечной группы',
            );
          }

          const group =
            await db.muscleGroups.get(
              muscle.muscleGroupId,
            );

          if (
            !group ||
            group.ownerId !== userId
          ) {
            throw new Error(
              'Мышечная группа не найдена',
            );
          }
        }

        for (const equipmentId of equipmentIds) {
          const equipment =
            await db.equipment.get(equipmentId);

          if (
            !equipment ||
            equipment.ownerId !== userId
          ) {
            throw new Error(
              'Оборудование не найдено',
            );
          }
        }

        await db.exerciseMuscles
          .where('exerciseId')
          .equals(exerciseId)
          .filter(
            (item) => item.ownerId === userId,
          )
          .delete();

        await db.exerciseEquipment
          .where('exerciseId')
          .equals(exerciseId)
          .filter(
            (item) => item.ownerId === userId,
          )
          .delete();

        const muscleRelations: ExerciseMuscle[] =
          muscles.map((muscle) => ({
            ...createOwnedEntity(userId),
            exerciseId,
            muscleGroupId: muscle.muscleGroupId,
            role: muscle.role,
          }));

        const equipmentRelations:
          ExerciseEquipment[] =
            equipmentIds.map((equipmentId) => ({
              ...createOwnedEntity(userId),
              exerciseId,
              equipmentId,
            }));

        await db.exerciseMuscles.bulkAdd(
          muscleRelations,
        );

        await db.exerciseEquipment.bulkAdd(
          equipmentRelations,
        );
      },
    );
  }

  private async validateExercise(
    userId: UUID,
    exerciseId: UUID,
  ): Promise<void> {
    const exercise =
      await db.exercises.get(exerciseId);

    if (
      !exercise ||
      exercise.ownerId !== userId
    ) {
      throw new Error(
        'Упражнение не найдено',
      );
    }
  }
}

export const exerciseRelationsRepository:
  ExerciseRelationsRepository =
    new LocalExerciseRelationsRepository();
