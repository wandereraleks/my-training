
import type {
  OwnedEntity,
  UUID,
} from '../base';

import type {
  ActivityType,
  LoadType,
  WeightMode,
  MuscleRole,
} from './types';

export interface Exercise extends OwnedEntity {
  name: string;
  activityType: ActivityType;
  loadType: LoadType;
  weightMode: WeightMode | null;

  description: string;
  technique: string;
  commonMistakes: string;
  personalNotes: string;

  isUnilateral: boolean;
  defaultRestSec: number;

  weightIncrementKg: number | null;
  progressionEnabled: boolean;

  isArchived: boolean;
}

export interface MuscleGroup extends OwnedEntity {
  name: string;
  parentId: UUID | null;
}

export interface Equipment extends OwnedEntity {
  name: string;
  description: string;
}

export interface ExerciseMuscle extends OwnedEntity {
  exerciseId: UUID;
  muscleGroupId: UUID;
  role: MuscleRole;
}

export interface ExerciseEquipment extends OwnedEntity {
  exerciseId: UUID;
  equipmentId: UUID;
}

export interface ExerciseAlternative extends OwnedEntity {
  exerciseId: UUID;
  alternativeId: UUID;
  priority: number;
  comment: string;
}

export type CreateExerciseInput = Pick<
  Exercise,
  'name' | 'activityType' | 'loadType'
> &
  Partial<
    Pick<
      Exercise,
      | 'weightMode'
      | 'description'
      | 'technique'
      | 'commonMistakes'
      | 'personalNotes'
      | 'isUnilateral'
      | 'defaultRestSec'
      | 'weightIncrementKg'
      | 'progressionEnabled'
    >
  >;

export type UpdateExerciseInput =
  Partial<CreateExerciseInput>;

export interface CreateExerciseAlternativeInput {
  exerciseId: UUID;
  alternativeId: UUID;
  comment?: string;
  createReverse?: boolean;
}
