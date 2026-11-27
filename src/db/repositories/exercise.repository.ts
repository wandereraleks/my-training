import { db } from '../database';

import {
  createOwnedEntity,
  now,
} from '../../shared/lib/entity';

import type { UUID } from '../../entities/base';

import type {
  Exercise,
  CreateExerciseInput,
  UpdateExerciseInput,
} from '../../entities/exercise/model';

export interface ExerciseListOptions {
  includeArchived?: boolean;
}

export interface ExerciseRepository {
  getAll(
    userId: UUID,
    options?: ExerciseListOptions,
  ): Promise<Exercise[]>;

  getById(
    userId: UUID,
    exerciseId: UUID,
  ): Promise<Exercise | undefined>;

  create(
    userId: UUID,
    input: CreateExerciseInput,
  ): Promise<Exercise>;

  update(
    userId: UUID,
    exerciseId: UUID,
    input: UpdateExerciseInput,
  ): Promise<Exercise>;

  archive(
    userId: UUID,
    exerciseId: UUID,
  ): Promise<void>;

  restore(
    userId: UUID,
    exerciseId: UUID,
  ): Promise<void>;
}
class LocalExerciseRepository implements ExerciseRepository {
  async getAll(
    userId: UUID,
    options?: ExerciseListOptions,
  ): Promise<Exercise[]> {
    const exercises = await db.exercises
      .where('ownerId')
      .equals(userId)
      .toArray();

    return exercises
      .filter(
        (exercise) =>
          options?.includeArchived || !exercise.isArchived,
      )
      .sort((a, b) =>
        a.name.localeCompare(b.name, 'ru'),
      );
  }

  async getById(
    userId: UUID,
    exerciseId: UUID,
  ): Promise<Exercise | undefined> {
    const exercise = await db.exercises.get(exerciseId);

    if (!exercise || exercise.ownerId !== userId) {
      return undefined;
    }

    return exercise;
  }
  async create(
  userId: UUID,
  input: CreateExerciseInput,
): Promise<Exercise> {
  const name = input.name.trim();

  if (!name) {
    throw new Error('Название упражнения обязательно');
  }

  const exercise: Exercise = {
    ...createOwnedEntity(userId),

    name,
    activityType: input.activityType,
    loadType: input.loadType,
    weightMode: input.weightMode ?? null,

    description: input.description ?? '',
    technique: input.technique ?? '',
    commonMistakes: input.commonMistakes ?? '',
    personalNotes: input.personalNotes ?? '',

    isUnilateral: input.isUnilateral ?? false,
    defaultRestSec: input.defaultRestSec ?? 60,
    weightIncrementKg: input.weightIncrementKg ?? null,
    progressionEnabled: input.progressionEnabled ?? false,

    isArchived: false,
  };

  await db.exercises.add(exercise);

  return exercise;
}
async update(
  userId: UUID,
  exerciseId: UUID,
  input: UpdateExerciseInput,
): Promise<Exercise> {
  return db.transaction('rw', db.exercises, async () => {
    const exercise = await this.getById(
      userId,
      exerciseId,
    );

    if (!exercise) {
      throw new Error('Упражнение не найдено');
    }

    const name = input.name?.trim() ?? exercise.name;

    if (!name) {
      throw new Error('Название упражнения обязательно');
    }

    const updatedExercise: Exercise = {
      ...exercise,
      ...input,
      name,
      updatedAt: now(),
      updatedBy: userId,
    };

    await db.exercises.put(updatedExercise);

    return updatedExercise;
  });
}
async archive(
  userId: UUID,
  exerciseId: UUID,
): Promise<void> {
  await this.setArchived(userId, exerciseId, true);
}

async restore(
  userId: UUID,
  exerciseId: UUID,
): Promise<void> {
  await this.setArchived(userId, exerciseId, false);
}

private async setArchived(
  userId: UUID,
  exerciseId: UUID,
  isArchived: boolean,
): Promise<void> {
  await db.transaction('rw', db.exercises, async () => {
    const exercise = await this.getById(
      userId,
      exerciseId,
    );

    if (!exercise) {
      throw new Error('Упражнение не найдено');
    }

    await db.exercises.update(exerciseId, {
      isArchived,
      updatedAt: now(),
      updatedBy: userId,
    });
  });
}
}
export const exerciseRepository: ExerciseRepository =
  new LocalExerciseRepository();