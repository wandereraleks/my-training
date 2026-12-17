
import { db } from '../database';

import {
  seedExerciseCatalog,
} from './exercise-catalog/catalog.seed';

import type { UUID } from '../../entities/base';

import {
  muscleGroupRepository,
} from '../repositories/muscle-group.repository';

import {
  equipmentRepository,
} from '../repositories/equipment.repository';

import {
  MUSCLE_GROUPS_SEED,
  type MuscleGroupSeed,
} from './muscle-groups.seed';

import {
  EQUIPMENT_SEED,
} from './equipment.seed';

function normalizeName(name: string): string {
  return name.trim().toLocaleLowerCase('ru');
}

async function seedMuscleGroups(
  userId: UUID,
  groups: MuscleGroupSeed[],
  parentId: UUID | null = null,
): Promise<void> {
  const existingGroups =
    await muscleGroupRepository.getChildren(
      userId,
      parentId,
    );

  for (const item of groups) {
    let group = existingGroups.find(
      (existing) =>
        normalizeName(existing.name) ===
        normalizeName(item.name),
    );

    if (!group) {
      group = await muscleGroupRepository.create(
        userId,
        {
          name: item.name,
          parentId,
        },
      );

      existingGroups.push(group);
    }

    if (item.children?.length) {
      await seedMuscleGroups(
        userId,
        item.children,
        group.id,
      );
    }
  }
}

async function seedEquipment(
  userId: UUID,
): Promise<void> {
  const existingEquipment =
    await equipmentRepository.getAll(userId);

  const existingNames = new Set(
    existingEquipment.map(
      (item) => normalizeName(item.name),
    ),
  );

  for (const item of EQUIPMENT_SEED) {
    const normalizedName =
      normalizeName(item.name);

    if (existingNames.has(normalizedName)) {
      continue;
    }

    await equipmentRepository.create(
      userId,
      item,
    );

    existingNames.add(normalizedName);
  }
}

export async function seedDatabase(
  userId: UUID,
): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.muscleGroups,
      db.equipment,
    ],
    async () => {
      await seedMuscleGroups(
        userId,
        MUSCLE_GROUPS_SEED,
      );

      await seedEquipment(userId);
    },
  );

  try {
    await seedExerciseCatalog(userId);
  } catch (error) {
    console.error(
      'Ошибка импорта каталога упражнений:',
      error,
    );
  }
}
