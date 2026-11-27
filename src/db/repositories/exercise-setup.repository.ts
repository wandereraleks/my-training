
import { db } from '../database';

import type {
  UUID,
} from '../../entities/base';

import type {
  ExerciseSetup,
  SetupParameter,
  CreateExerciseSetupInput,
  UpdateExerciseSetupInput,
} from '../../entities/exercise/setup';

import {
  createId,
  createOwnedEntity,
  now,
} from '../../shared/lib/entity';

export interface SetupListOptions {
  includeArchived?: boolean;
}

export interface ExerciseSetupRepository {
  getAll(
    userId: UUID,
    exerciseId: UUID,
    options?: SetupListOptions,
  ): Promise<ExerciseSetup[]>;

  getById(
    userId: UUID,
    setupId: UUID,
  ): Promise<ExerciseSetup | undefined>;

  create(
    userId: UUID,
    input: CreateExerciseSetupInput,
  ): Promise<ExerciseSetup>;

  update(
    userId: UUID,
    setupId: UUID,
    input: UpdateExerciseSetupInput,
  ): Promise<ExerciseSetup>;

  copy(
    userId: UUID,
    setupId: UUID,
  ): Promise<ExerciseSetup>;

  setDefault(
    userId: UUID,
    setupId: UUID,
  ): Promise<void>;

  archive(
    userId: UUID,
    setupId: UUID,
  ): Promise<void>;

  restore(
    userId: UUID,
    setupId: UUID,
  ): Promise<void>;
}

class LocalExerciseSetupRepository
  implements ExerciseSetupRepository
{
  async getAll(
    userId: UUID,
    exerciseId: UUID,
    options: SetupListOptions = {},
  ): Promise<ExerciseSetup[]> {
    const setups = await db.exerciseSetups
      .where('exerciseId')
      .equals(exerciseId)
      .filter(
        (setup) =>
          setup.ownerId === userId &&
          (
            options.includeArchived === true ||
            !setup.isArchived
          ),
      )
      .toArray();

    return setups.sort((a, b) => {
      if (a.isArchived !== b.isArchived) {
        return Number(a.isArchived) -
          Number(b.isArchived);
      }

      if (a.isDefault !== b.isDefault) {
        return Number(b.isDefault) -
          Number(a.isDefault);
      }

      return a.name.localeCompare(
        b.name,
        'ru',
      );
    });
  }

  async getById(
    userId: UUID,
    setupId: UUID,
  ): Promise<ExerciseSetup | undefined> {
    const setup =
      await db.exerciseSetups.get(setupId);

    if (!setup || setup.ownerId !== userId) {
      return undefined;
    }

    return setup;
  }

  async create(
    userId: UUID,
    input: CreateExerciseSetupInput,
  ): Promise<ExerciseSetup> {
    return db.transaction(
      'rw',
      [
        db.exercises,
        db.equipment,
        db.exerciseSetups,
      ],
      async () => {
        await this.validateExercise(
          userId,
          input.exerciseId,
        );

        const normalized =
          await this.normalizeInput(
            userId,
            input,
          );

        const setup: ExerciseSetup = {
          ...createOwnedEntity(userId),

          ...normalized,

          photoIds: [],

          isArchived: false,
        };

        if (setup.isDefault) {
          await this.clearDefault(
            userId,
            setup.exerciseId,
          );
        }

        await db.exerciseSetups.add(setup);

        return setup;
      },
    );
  }

  async update(
    userId: UUID,
    setupId: UUID,
    input: UpdateExerciseSetupInput,
  ): Promise<ExerciseSetup> {
    return db.transaction(
      'rw',
      [
        db.exercises,
        db.equipment,
        db.exerciseSetups,
      ],
      async () => {
        const existing =
          await this.requireSetup(
            userId,
            setupId,
          );

        await this.validateExercise(
          userId,
          existing.exerciseId,
        );

        const normalized =
          await this.normalizeInput(
            userId,
            {
              ...existing,
              ...input,
              exerciseId: existing.exerciseId,
            },
          );

        if (
          existing.isArchived &&
          normalized.isDefault
        ) {
          throw new Error(
            'Архивную настройку нельзя ' +
            'установить по умолчанию',
          );
        }

        const updated: ExerciseSetup = {
          ...existing,
          ...normalized,

          updatedAt: now(),
          updatedBy: userId,
        };

        if (updated.isDefault) {
          await this.clearDefault(
            userId,
            updated.exerciseId,
            updated.id,
          );
        }

        await db.exerciseSetups.put(updated);

        return updated;
      },
    );
  }

  async copy(
    userId: UUID,
    setupId: UUID,
  ): Promise<ExerciseSetup> {
    const source =
      await this.requireSetup(
        userId,
        setupId,
      );

    return this.create(
      userId,
      {
        exerciseId: source.exerciseId,
        equipmentId: source.equipmentId,

        name: `${source.name} — копия`,

        manufacturer: source.manufacturer,
        model: source.model,

        parameters: source.parameters.map(
          (parameter) => ({
            ...parameter,
            id: createId(),
          }),
        ),

        instructions: source.instructions,
        notes: source.notes,

        barWeightKg: source.barWeightKg,

        isDefault: false,
      },
    );
  }

  async setDefault(
    userId: UUID,
    setupId: UUID,
  ): Promise<void> {
    await this.update(
      userId,
      setupId,
      {
        isDefault: true,
      },
    );
  }

  async archive(
    userId: UUID,
    setupId: UUID,
  ): Promise<void> {
    await db.transaction(
      'rw',
      db.exerciseSetups,
      async () => {
        await this.requireSetup(
          userId,
          setupId,
        );

        await db.exerciseSetups.update(
          setupId,
          {
            isArchived: true,
            isDefault: false,

            updatedAt: now(),
            updatedBy: userId,
          },
        );
      },
    );
  }

  async restore(
    userId: UUID,
    setupId: UUID,
  ): Promise<void> {
    await db.transaction(
      'rw',
      db.exerciseSetups,
      async () => {
        const setup =
          await this.requireSetup(
            userId,
            setupId,
          );

        if (!setup.isArchived) {
          return;
        }

        await db.exerciseSetups.update(
          setupId,
          {
            isArchived: false,
            isDefault: false,

            updatedAt: now(),
            updatedBy: userId,
          },
        );
      },
    );
  }

  private async requireSetup(
    userId: UUID,
    setupId: UUID,
  ): Promise<ExerciseSetup> {
    const setup =
      await this.getById(
        userId,
        setupId,
      );

    if (!setup) {
      throw new Error(
        'Настройка оборудования не найдена',
      );
    }

    return setup;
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

  private async validateEquipment(
    userId: UUID,
    equipmentId: UUID | null,
  ): Promise<void> {
    if (equipmentId === null) {
      return;
    }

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

  private normalizeParameters(
    parameters: SetupParameter[],
  ): SetupParameter[] {
    const ids = new Set<UUID>();

    return parameters.map(
      (parameter, index) => {
        const name = parameter.name.trim();
        const value = parameter.value.trim();

        if (!name) {
          throw new Error(
            `У параметра №${index + 1} ` +
            'не указано название',
          );
        }

        if (!value) {
          throw new Error(
            `У параметра «${name}» ` +
            'не указано значение',
          );
        }

        const id =
          parameter.id || createId();

        if (ids.has(id)) {
          throw new Error(
            'Обнаружены повторяющиеся ' +
            'идентификаторы параметров',
          );
        }

        ids.add(id);

        return {
          id,
          name,
          value,

          unit:
            parameter.unit?.trim() || null,

          sortOrder: index,
        };
      },
    );
  }

  private async normalizeInput(
    userId: UUID,
    input: CreateExerciseSetupInput,
  ) {
    const name = input.name.trim();

    if (!name) {
      throw new Error(
        'Укажи название настройки',
      );
    }

    const equipmentId =
      input.equipmentId ?? null;

    await this.validateEquipment(
      userId,
      equipmentId,
    );

    const barWeightKg =
      input.barWeightKg ?? null;

    if (
      barWeightKg !== null &&
      (
        !Number.isFinite(barWeightKg) ||
        barWeightKg < 0
      )
    ) {
      throw new Error(
        'Вес грифа должен быть ' +
        'неотрицательным числом',
      );
    }

    return {
      exerciseId: input.exerciseId,
      equipmentId,

      name,

      manufacturer:
        input.manufacturer?.trim() ?? '',

      model:
        input.model?.trim() ?? '',

      parameters:
        this.normalizeParameters(
          input.parameters ?? [],
        ),

      instructions:
        input.instructions?.trim() ?? '',

      notes:
        input.notes?.trim() ?? '',

      barWeightKg,

      isDefault:
        input.isDefault ?? false,
    };
  }

  private async clearDefault(
    userId: UUID,
    exerciseId: UUID,
    excludeId?: UUID,
  ): Promise<void> {
    const timestamp = now();

    await db.exerciseSetups
      .where('exerciseId')
      .equals(exerciseId)
      .filter(
        (setup) =>
          setup.ownerId === userId &&
          setup.isDefault &&
          setup.id !== excludeId,
      )
      .modify({
        isDefault: false,

        updatedAt: timestamp,
        updatedBy: userId,
      });
  }
}

export const exerciseSetupRepository =
  new LocalExerciseSetupRepository();
