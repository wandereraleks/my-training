
import { db } from '../../db/database';

import type { UUID } from '../../entities/base';

import type {
  Exercise,
  CreateExerciseInput,
} from '../../entities/exercise/model';

import {
  ActivityType,
  LoadType,
  WeightMode,
} from '../../entities/exercise/types';

import {
  exerciseRepository,
} from '../../db/repositories/exercise.repository';

import {
  exerciseRelationsRepository,
} from '../../db/repositories/exercise-relations.repository';

import type {
  SaveExerciseInput,
  ExerciseEditorData,
} from './types';

class ExerciseService {
  async create(
    userId: UUID,
    input: SaveExerciseInput,
  ): Promise<Exercise> {
    const validatedExercise =
      this.validateExercise(input.exercise);

    return db.transaction(
      'rw',
      [
        db.exercises,
        db.muscleGroups,
        db.equipment,
        db.exerciseMuscles,
        db.exerciseEquipment,
      ],
      async () => {
        const exercise =
          await exerciseRepository.create(
            userId,
            validatedExercise,
          );

        await exerciseRelationsRepository
          .setRelations(
            userId,
            exercise.id,
            input.muscles,
            input.equipmentIds,
          );

        return exercise;
      },
    );
  }

  async update(
    userId: UUID,
    exerciseId: UUID,
    input: SaveExerciseInput,
  ): Promise<Exercise> {
    const validatedExercise =
      this.validateExercise(input.exercise);

    return db.transaction(
      'rw',
      [
        db.exercises,
        db.muscleGroups,
        db.equipment,
        db.exerciseMuscles,
        db.exerciseEquipment,
      ],
      async () => {
        const exercise =
          await exerciseRepository.update(
            userId,
            exerciseId,
            validatedExercise,
          );

        await exerciseRelationsRepository
          .setRelations(
            userId,
            exerciseId,
            input.muscles,
            input.equipmentIds,
          );

        return exercise;
      },
    );
  }

  async getEditorData(
    userId: UUID,
    exerciseId: UUID,
  ): Promise<ExerciseEditorData> {
    return db.transaction(
      'r',
      [
        db.exercises,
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

        const relations =
          await exerciseRelationsRepository
            .getRelations(
              userId,
              exerciseId,
            );

        return {
          exercise,
          muscles: relations.muscles.map(
            (item) => ({
              muscleGroupId: item.muscleGroupId,
              role: item.role,
            }),
          ),
          equipmentIds: relations.equipment.map(
            (item) => item.equipmentId,
          ),
        };
      },
    );
  }

  async archive(
    userId: UUID,
    exerciseId: UUID,
  ): Promise<void> {
    await exerciseRepository.archive(
      userId,
      exerciseId,
    );
  }

  async restore(
    userId: UUID,
    exerciseId: UUID,
  ): Promise<void> {
    await exerciseRepository.restore(
      userId,
      exerciseId,
    );
  }

  private validateExercise(
    input: CreateExerciseInput,
  ): CreateExerciseInput {
    const name = input.name.trim();

    if (!name) {
      throw new Error(
        'Введите название упражнения',
      );
    }

    if (!Object.values(ActivityType).includes(
      input.activityType,
    )) {
      throw new Error(
        'Недопустимый тип активности',
      );
    }

    if (!Object.values(LoadType).includes(
      input.loadType,
    )) {
      throw new Error(
        'Недопустимый тип нагрузки',
      );
    }

    const defaultRestSec =
      input.defaultRestSec ?? 60;

    if (
      !Number.isInteger(defaultRestSec) ||
      defaultRestSec < 0
    ) {
      throw new Error(
        'Время отдыха должно быть целым неотрицательным числом',
      );
    }

    const hasWeight =
      input.loadType === LoadType.EXTERNAL_WEIGHT ||
      input.loadType === LoadType.ASSISTED;

    const weightMode = hasWeight
      ? input.weightMode ?? WeightMode.TOTAL
      : null;

    if (
      weightMode !== null &&
      !Object.values(WeightMode).includes(weightMode)
    ) {
      throw new Error(
        'Недопустимый способ учёта веса',
      );
    }

    const progressionEnabled =
      input.loadType === LoadType.EXTERNAL_WEIGHT &&
      (input.progressionEnabled ?? false);

    const weightIncrementKg =
      input.loadType === LoadType.EXTERNAL_WEIGHT
        ? input.weightIncrementKg ?? null
        : null;

    if (
      weightIncrementKg !== null &&
      (
        !Number.isFinite(weightIncrementKg) ||
        weightIncrementKg <= 0
      )
    ) {
      throw new Error(
        'Шаг увеличения веса должен быть больше нуля',
      );
    }

    if (
      progressionEnabled &&
      weightIncrementKg === null
    ) {
      throw new Error(
        'Укажите шаг увеличения веса',
      );
    }

    return {
      name,
      activityType: input.activityType,
      loadType: input.loadType,
      weightMode,
      description: input.description ?? '',
      technique: input.technique ?? '',
      commonMistakes: input.commonMistakes ?? '',
      personalNotes: input.personalNotes ?? '',
      isUnilateral: input.isUnilateral ?? false,
      defaultRestSec,
      progressionEnabled,
      weightIncrementKg,
    };
  }
}

export const exerciseService =
  new ExerciseService();
