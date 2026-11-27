
import type {
  OwnedEntity,
  UUID,
} from '../base';

export interface SetupParameter {
  id: UUID;
  name: string;
  value: string;
  unit: string | null;
  sortOrder: number;
}

export interface ExerciseSetup extends OwnedEntity {
  exerciseId: UUID;
  equipmentId: UUID | null;

  name: string;

  manufacturer?: string;
  model?: string;

  parameters: SetupParameter[];

  instructions: string;
  notes: string;

  photoIds: UUID[];

  barWeightKg: number | null;

  isDefault: boolean;
  isArchived: boolean;
}

export interface CreateExerciseSetupInput {
  exerciseId: UUID;
  equipmentId?: UUID | null;

  name: string;

  manufacturer?: string;
  model?: string;

  parameters?: SetupParameter[];

  instructions?: string;
  notes?: string;

  barWeightKg?: number | null;

  isDefault?: boolean;
}

export type UpdateExerciseSetupInput =
  Partial<
    Omit<
      CreateExerciseSetupInput,
      'exerciseId'
    >
  >;
