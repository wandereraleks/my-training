
import { db } from '../../db/database';

import type {
  UUID,
} from '../../entities/base';

import {
  exerciseRepository,
} from '../../db/repositories/exercise.repository';

import {
  exerciseRelationsRepository,
} from '../../db/repositories/exercise-relations.repository';

import {
  muscleGroupRepository,
} from '../../db/repositories/muscle-group.repository';

import {
  equipmentRepository,
} from '../../db/repositories/equipment.repository';

import type {
  ExerciseDetailsData,
} from './types';

class ExerciseDetailsService {
  async getDetails(
    userId: UUID,
    exerciseId: UUID,
  ): Promise<ExerciseDetailsData> {
    return db.transaction(
      'r',
      [
        db.exercises,
        db.muscleGroups,
        db.equipment,
        db.exerciseMuscles,
        db.exerciseEquipment,
      ],
      async () => {
        const exercise =
          await exerciseRepository.getById(
            userId,
            exerciseId,
          );

        if (!exercise) {
          throw new Error(
            'Упражнение не найдено',
          );
        }

        const [
          relations,
          muscleGroups,
          equipment,
        ] = await Promise.all([
          exerciseRelationsRepository.getRelations(
            userId,
            exerciseId,
          ),
          muscleGroupRepository.getAll(userId),
          equipmentRepository.getAll(userId),
        ]);

        const muscleMap = new Map(
          muscleGroups.map((group) => [
            group.id,
            group,
          ]),
        );

        const equipmentMap = new Map(
          equipment.map((item) => [
            item.id,
            item,
          ]),
        );

        return {
          exercise,

          muscles: relations.muscles.flatMap(
            (relation) => {
              const group = muscleMap.get(
                relation.muscleGroupId,
              );

              return group
                ? [{
                    group,
                    role: relation.role,
                  }]
                : [];
            },
          ),

          equipment: relations.equipment.flatMap(
            (relation) => {
              const item = equipmentMap.get(
                relation.equipmentId,
              );

              return item ? [item] : [];
            },
          ),
        };
      },
    );
  }
}

export const exerciseDetailsService =
  new ExerciseDetailsService();
