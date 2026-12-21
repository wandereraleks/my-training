import type {
  OwnedEntity,
  UUID,
} from '../../../entities/base';

import type {
  ActivityType,
  LoadType,
  WeightMode,
} from '../../../entities/exercise/types';

export interface CatalogExercise {
  exerciseKey: string;

  name: string;
  activityType: ActivityType;
  loadType: LoadType;
  weightMode: WeightMode | null;

  description: string;
  technique: string;
  commonMistakes: string;

  isUnilateral: boolean;
  defaultRestSec?: number;
  weightIncrementKg: number | null;
  progressionEnabled: boolean;

  muscles: {
    primary: string[];
    secondary: string[];
  };

  equipment: string[];
  alternativeKeys: string[];

  image: string | null;
  imageAttribution?: string;
}

export interface ExerciseCatalogBatch {
  format: 'my-training-exercise-catalog';
  schemaVersion: 1;
  catalogId: string;
  batchId: string;
  exercises: CatalogExercise[];
}

export interface ExerciseCatalogEntry extends OwnedEntity {
  catalogId: string;
  exerciseKey: string;
  exerciseId: UUID;
  batchId: string;
  alternativeKeys?: string[];
}

export interface ExerciseCatalogImport extends OwnedEntity {
  catalogId: string;
  batchId: string;
  schemaVersion: number;
  importedAt: string;
  createdExerciseCount: number;
  linkedExerciseCount: number;
}
