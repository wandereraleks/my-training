
export type UUID = string;

export type ISODateTime = string;

export interface BaseEntity {
  id: UUID;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface OwnedEntity extends BaseEntity {
  ownerId: UUID;
  createdBy: UUID;
  updatedBy: UUID;
}
