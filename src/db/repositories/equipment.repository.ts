
import { db } from '../database';

import type { UUID } from '../../entities/base';
import type { Equipment } from '../../entities/exercise/model';

import {
  createOwnedEntity,
  now,
} from '../../shared/lib/entity';

export interface CreateEquipmentInput {
  name: string;
  description?: string;
}

export type UpdateEquipmentInput =
  Partial<CreateEquipmentInput>;

export interface EquipmentRepository {
  getAll(userId: UUID): Promise<Equipment[]>;

  getById(
    userId: UUID,
    equipmentId: UUID,
  ): Promise<Equipment | undefined>;

  create(
    userId: UUID,
    input: CreateEquipmentInput,
  ): Promise<Equipment>;

  update(
    userId: UUID,
    equipmentId: UUID,
    input: UpdateEquipmentInput,
  ): Promise<Equipment>;
}

class LocalEquipmentRepository
  implements EquipmentRepository
{
  async getAll(
    userId: UUID,
  ): Promise<Equipment[]> {
    const equipment = await db.equipment
      .where('ownerId')
      .equals(userId)
      .toArray();

    return equipment.sort((a, b) =>
      a.name.localeCompare(b.name, 'ru'),
    );
  }

  async getById(
    userId: UUID,
    equipmentId: UUID,
  ): Promise<Equipment | undefined> {
    const equipment =
      await db.equipment.get(equipmentId);

    if (
      !equipment ||
      equipment.ownerId !== userId
    ) {
      return undefined;
    }

    return equipment;
  }

  async create(
    userId: UUID,
    input: CreateEquipmentInput,
  ): Promise<Equipment> {
    const name = input.name.trim();

    if (!name) {
      throw new Error(
        'Название оборудования обязательно',
      );
    }

    return db.transaction(
      'rw',
      db.equipment,
      async () => {
        await this.validateUniqueName(
          userId,
          name,
        );

        const equipment: Equipment = {
          ...createOwnedEntity(userId),
          name,
          description: input.description ?? '',
        };

        await db.equipment.add(equipment);

        return equipment;
      },
    );
  }

  async update(
    userId: UUID,
    equipmentId: UUID,
    input: UpdateEquipmentInput,
  ): Promise<Equipment> {
    return db.transaction(
      'rw',
      db.equipment,
      async () => {
        const equipment = await this.getById(
          userId,
          equipmentId,
        );

        if (!equipment) {
          throw new Error(
            'Оборудование не найдено',
          );
        }

        const name =
          input.name?.trim() ?? equipment.name;

        if (!name) {
          throw new Error(
            'Название оборудования обязательно',
          );
        }

        await this.validateUniqueName(
          userId,
          name,
          equipmentId,
        );

        const updatedEquipment: Equipment = {
          ...equipment,
          name,
          description:
            input.description ??
            equipment.description,
          updatedAt: now(),
          updatedBy: userId,
        };

        await db.equipment.put(
          updatedEquipment,
        );

        return updatedEquipment;
      },
    );
  }

  private async validateUniqueName(
    userId: UUID,
    name: string,
    excludeId?: UUID,
  ): Promise<void> {
    const equipment = await this.getAll(userId);

    const duplicate = equipment.some(
      (item) =>
        item.id !== excludeId &&
        item.name.toLocaleLowerCase('ru') ===
          name.toLocaleLowerCase('ru'),
    );

    if (duplicate) {
      throw new Error(
        'Такое оборудование уже существует',
      );
    }
  }
}

export const equipmentRepository:
  EquipmentRepository =
    new LocalEquipmentRepository();
