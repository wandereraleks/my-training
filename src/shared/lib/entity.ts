
import type {
  BaseEntity,
  OwnedEntity,
  UUID,
} from '../../entities/base';

export function createId(): UUID {
  return crypto.randomUUID();
}

export function now(): string {
  return new Date().toISOString();
}

export function createBaseEntity(): BaseEntity {
  const timestamp = now();

  return {
    id: createId(),
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function createOwnedEntity(
  userId: UUID,
): OwnedEntity {
  return {
    ...createBaseEntity(),
    ownerId: userId,
    createdBy: userId,
    updatedBy: userId,
  };
}
