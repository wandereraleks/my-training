
import { db } from '../database';

import {
  createOwnedEntity,
  now,
} from '../../shared/lib/entity';

import type {
  UUID,
} from '../../entities/base';

import type {
  Exercise,
  ExerciseAlternative,
  CreateExerciseAlternativeInput,
} from '../../entities/exercise/model';

import {
  exerciseRepository,
} from './exercise.repository';

export interface ExerciseAlternativeListOptions {
  includeArchived?: boolean;
}

export interface ExerciseAlternativeCandidateOptions {
  sameActivityTypeOnly?: boolean;
}

export interface ExerciseAlternativeItem {
  relation: ExerciseAlternative;
  exercise: Exercise;
}

export interface ExerciseAlternativeRepository {
  getAll(
    userId: UUID,
    exerciseId: UUID,
    options?: ExerciseAlternativeListOptions,
  ): Promise<ExerciseAlternativeItem[]>;

  getById(
    userId: UUID,
    relationId: UUID,
  ): Promise<ExerciseAlternative | undefined>;

  getCandidates(
    userId: UUID,
    exerciseId: UUID,
    options?: ExerciseAlternativeCandidateOptions,
  ): Promise<Exercise[]>;

  create(
    userId: UUID,
    input: CreateExerciseAlternativeInput,
  ): Promise<ExerciseAlternative>;

  updateComment(
    userId: UUID,
    relationId: UUID,
    comment: string,
  ): Promise<ExerciseAlternative>;

  reorder(
    userId: UUID,
    exerciseId: UUID,
    orderedRelationIds: UUID[],
  ): Promise<void>;

  remove(
    userId: UUID,
    relationId: UUID,
  ): Promise<void>;
}

class LocalExerciseAlternativeRepository
  implements ExerciseAlternativeRepository {

  async getAll(
    userId: UUID,
    exerciseId: UUID,
    options?: ExerciseAlternativeListOptions,
  ): Promise<ExerciseAlternativeItem[]> {
    return db.transaction(
      'r',
      db.exercises,
      db.exerciseAlternatives,
      async () => {
        const source =
          await this.requireExercise(
            userId,
            exerciseId,
          );

        const includeArchived =
          options?.includeArchived ?? false;

        if (
          source.isArchived &&
          !includeArchived
        ) {
          return [];
        }

        const relations =
          await this.getRelations(
            userId,
            exerciseId,
          );

        const exercises =
          await db.exercises.bulkGet(
            relations.map(
              (relation) =>
                relation.alternativeId,
            ),
          );

        const items: ExerciseAlternativeItem[] =
          [];

        relations.forEach(
          (relation, index) => {
            const exercise = exercises[index];

            if (
              !exercise ||
              exercise.ownerId !== userId
            ) {
              return;
            }

            if (
              exercise.isArchived &&
              !includeArchived
            ) {
              return;
            }

            items.push({
              relation,
              exercise,
            });
          },
        );

        return items;
      },
    );
  }

  async getById(
    userId: UUID,
    relationId: UUID,
  ): Promise<ExerciseAlternative | undefined> {
    const relation =
      await db.exerciseAlternatives.get(
        relationId,
      );

    if (
      !relation ||
      relation.ownerId !== userId
    ) {
      return undefined;
    }

    return relation;
  }

  async getCandidates(
    userId: UUID,
    exerciseId: UUID,
    options?: ExerciseAlternativeCandidateOptions,
  ): Promise<Exercise[]> {
    return db.transaction(
      'r',
      db.exercises,
      db.exerciseAlternatives,
      async () => {
        const source =
          await this.requireExercise(
            userId,
            exerciseId,
          );

        if (source.isArchived) {
          return [];
        }

        const sameActivityTypeOnly =
          options?.sameActivityTypeOnly ?? true;

        const exercises =
          await exerciseRepository.getAll(
            userId,
          );

        const relations =
          await this.getRelations(
            userId,
            exerciseId,
          );

        const existingIds = new Set(
          relations.map(
            (relation) =>
              relation.alternativeId,
          ),
        );

        return exercises.filter(
          (exercise) => {
            if (
              exercise.id === exerciseId
            ) {
              return false;
            }

            if (
              existingIds.has(exercise.id)
            ) {
              return false;
            }

            if (
              sameActivityTypeOnly &&
              exercise.activityType !==
                source.activityType
            ) {
              return false;
            }

            return true;
          },
        );
      },
    );
  }

  async create(
    userId: UUID,
    input: CreateExerciseAlternativeInput,
  ): Promise<ExerciseAlternative> {
    if (
      input.exerciseId === input.alternativeId
    ) {
      throw new Error(
        'Упражнение не может быть альтернативой самому себе',
      );
    }

    return db.transaction(
      'rw',
      db.exercises,
      db.exerciseAlternatives,
      async () => {
        const source =
          await this.requireExercise(
            userId,
            input.exerciseId,
          );

        const alternative =
          await this.requireExercise(
            userId,
            input.alternativeId,
          );

        if (
          source.isArchived ||
          alternative.isArchived
        ) {
          throw new Error(
            'Нельзя создавать связи с архивными упражнениями',
          );
        }

        const existing =
          await this.findRelation(
            input.exerciseId,
            input.alternativeId,
          );

        if (existing) {
          throw new Error(
            'Это упражнение уже добавлено в альтернативы',
          );
        }

        const priority =
          await this.getNextPriority(
            userId,
            input.exerciseId,
          );

        const relation: ExerciseAlternative = {
          ...createOwnedEntity(userId),

          exerciseId: input.exerciseId,
          alternativeId: input.alternativeId,

          priority,

          comment:
            input.comment?.trim() ?? '',
        };

        await db.exerciseAlternatives.add(
          relation,
        );

        const createReverse =
          input.createReverse ?? true;

        if (createReverse) {
          const existingReverse =
            await this.findRelation(
              input.alternativeId,
              input.exerciseId,
            );

          if (
            existingReverse &&
            existingReverse.ownerId !== userId
          ) {
            throw new Error(
              'Обратная связь недоступна',
            );
          }

          if (!existingReverse) {
            const reversePriority =
              await this.getNextPriority(
                userId,
                input.alternativeId,
              );

            const reverseRelation:
              ExerciseAlternative = {
                ...createOwnedEntity(userId),

                exerciseId:
                  input.alternativeId,

                alternativeId:
                  input.exerciseId,

                priority: reversePriority,

                comment: '',
              };

            await db.exerciseAlternatives.add(
              reverseRelation,
            );
          }
        }

        return relation;
      },
    );
  }

  async updateComment(
    userId: UUID,
    relationId: UUID,
    comment: string,
  ): Promise<ExerciseAlternative> {
    return db.transaction(
      'rw',
      db.exercises,
      db.exerciseAlternatives,
      async () => {
        const relation =
          await this.requireRelation(
            userId,
            relationId,
          );

        await this.requireExercise(
          userId,
          relation.exerciseId,
        );

        const updatedRelation:
          ExerciseAlternative = {
            ...relation,

            comment: comment.trim(),

            updatedAt: now(),
            updatedBy: userId,
          };

        await db.exerciseAlternatives.put(
          updatedRelation,
        );

        return updatedRelation;
      },
    );
  }

  async reorder(
    userId: UUID,
    exerciseId: UUID,
    orderedRelationIds: UUID[],
  ): Promise<void> {
    await db.transaction(
      'rw',
      db.exercises,
      db.exerciseAlternatives,
      async () => {
        await this.requireExercise(
          userId,
          exerciseId,
        );

        const relations =
          await this.getRelations(
            userId,
            exerciseId,
          );

        const uniqueIds = new Set(
          orderedRelationIds,
        );

        if (
          uniqueIds.size !==
          orderedRelationIds.length
        ) {
          throw new Error(
            'Список альтернатив содержит дубликаты',
          );
        }

        if (
          orderedRelationIds.length !==
          relations.length
        ) {
          throw new Error(
            'Необходимо передать полный список альтернатив',
          );
        }

        const relationMap = new Map(
          relations.map(
            (relation) => [
              relation.id,
              relation,
            ],
          ),
        );

        const orderedRelations =
          orderedRelationIds.map(
            (relationId) => {
              const relation =
                relationMap.get(relationId);

              if (!relation) {
                throw new Error(
                  'Недопустимая связь в списке альтернатив',
                );
              }

              return relation;
            },
          );

        await this.savePriorities(
          userId,
          orderedRelations,
        );
      },
    );
  }

  async remove(
    userId: UUID,
    relationId: UUID,
  ): Promise<void> {
    await db.transaction(
      'rw',
      db.exercises,
      db.exerciseAlternatives,
      async () => {
        const relation =
          await this.requireRelation(
            userId,
            relationId,
          );

        await this.requireExercise(
          userId,
          relation.exerciseId,
        );

        await db.exerciseAlternatives.delete(
          relationId,
        );

        const remainingRelations =
          await this.getRelations(
            userId,
            relation.exerciseId,
          );

        await this.savePriorities(
          userId,
          remainingRelations,
        );
      },
    );
  }

  private async requireExercise(
    userId: UUID,
    exerciseId: UUID,
  ): Promise<Exercise> {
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

    return exercise;
  }

  private async requireRelation(
    userId: UUID,
    relationId: UUID,
  ): Promise<ExerciseAlternative> {
    const relation =
      await this.getById(
        userId,
        relationId,
      );

    if (!relation) {
      throw new Error(
        'Связь с альтернативным упражнением не найдена',
      );
    }

    return relation;
  }

  private async getRelations(
    userId: UUID,
    exerciseId: UUID,
  ): Promise<ExerciseAlternative[]> {
    const relations =
      await db.exerciseAlternatives
        .where('exerciseId')
        .equals(exerciseId)
        .filter(
          (relation) =>
            relation.ownerId === userId,
        )
        .toArray();

    return relations.sort(
      (a, b) =>
        a.priority - b.priority ||
        a.createdAt.localeCompare(
          b.createdAt,
        ) ||
        a.id.localeCompare(b.id),
    );
  }

  private async findRelation(
    exerciseId: UUID,
    alternativeId: UUID,
  ): Promise<ExerciseAlternative | undefined> {
    return db.exerciseAlternatives
      .where('[exerciseId+alternativeId]')
      .equals([
        exerciseId,
        alternativeId,
      ])
      .first();
  }

  private async getNextPriority(
    userId: UUID,
    exerciseId: UUID,
  ): Promise<number> {
    const relations =
      await this.getRelations(
        userId,
        exerciseId,
      );

    const maxPriority =
      relations.reduce(
        (max, relation) =>
          Math.max(
            max,
            relation.priority,
          ),
        0,
      );

    return maxPriority + 1;
  }

  private async savePriorities(
    userId: UUID,
    relations: ExerciseAlternative[],
  ): Promise<void> {
    const timestamp = now();

    const updatedRelations = relations
      .map((relation, index) => {
        const priority = index + 1;

        if (
          relation.priority === priority
        ) {
          return null;
        }

        return {
          ...relation,

          priority,

          updatedAt: timestamp,
          updatedBy: userId,
        };
      })
      .filter(
        (
          relation,
        ): relation is ExerciseAlternative =>
          relation !== null,
      );

    if (
      updatedRelations.length > 0
    ) {
      await db.exerciseAlternatives.bulkPut(
        updatedRelations,
      );
    }
  }
}

export const exerciseAlternativeRepository:
  ExerciseAlternativeRepository =
    new LocalExerciseAlternativeRepository();
