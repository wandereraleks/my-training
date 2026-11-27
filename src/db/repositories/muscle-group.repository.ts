
import { db } from '../database';

import type { UUID } from '../../entities/base';

import type {
  MuscleGroup,
} from '../../entities/exercise/model';

import {
  createOwnedEntity,
} from '../../shared/lib/entity';

export interface CreateMuscleGroupInput {
  name: string;
  parentId?: UUID | null;
}

export interface MuscleGroupRepository {
  getAll(userId: UUID): Promise<MuscleGroup[]>;

  getById(
    userId: UUID,
    muscleGroupId: UUID,
  ): Promise<MuscleGroup | undefined>;

  getChildren(
    userId: UUID,
    parentId: UUID | null,
  ): Promise<MuscleGroup[]>;

  create(
    userId: UUID,
    input: CreateMuscleGroupInput,
  ): Promise<MuscleGroup>;
}

class LocalMuscleGroupRepository
  implements MuscleGroupRepository
{
  async getAll(
    userId: UUID,
  ): Promise<MuscleGroup[]> {
    const groups = await db.muscleGroups
      .where('ownerId')
      .equals(userId)
      .toArray();

    return groups.sort((a, b) =>
      a.name.localeCompare(b.name, 'ru'),
    );
  }

  async getById(
    userId: UUID,
    muscleGroupId: UUID,
  ): Promise<MuscleGroup | undefined> {
    const group =
      await db.muscleGroups.get(muscleGroupId);

    if (!group || group.ownerId !== userId) {
      return undefined;
    }

    return group;
  }

  async getChildren(
    userId: UUID,
    parentId: UUID | null,
  ): Promise<MuscleGroup[]> {
    const groups = await this.getAll(userId);

    return groups.filter(
      (group) => group.parentId === parentId,
    );
  }

  async create(
    userId: UUID,
    input: CreateMuscleGroupInput,
  ): Promise<MuscleGroup> {
    const name = input.name.trim();
    const parentId = input.parentId ?? null;

    if (!name) {
      throw new Error(
        'Название мышечной группы обязательно',
      );
    }

    return db.transaction(
      'rw',
      db.muscleGroups,
      async () => {
        if (parentId !== null) {
          const parent = await this.getById(
            userId,
            parentId,
          );

          if (!parent) {
            throw new Error(
              'Родительская мышечная группа не найдена',
            );
          }
        }

        const siblings = await this.getChildren(
          userId,
          parentId,
        );

        const duplicate = siblings.some(
          (group) =>
            group.name.toLocaleLowerCase('ru') ===
            name.toLocaleLowerCase('ru'),
        );

        if (duplicate) {
          throw new Error(
            'Такая мышечная группа уже существует',
          );
        }

        const group: MuscleGroup = {
          ...createOwnedEntity(userId),
          name,
          parentId,
        };

        await db.muscleGroups.add(group);

        return group;
      },
    );
  }
}

export const muscleGroupRepository:
  MuscleGroupRepository =
    new LocalMuscleGroupRepository();
