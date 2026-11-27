
import type { UUID } from '../../entities/base';

import type {
  Exercise,
  MuscleGroup,
  Equipment,
} from '../../entities/exercise/model';

import type {
  ActivityType,
  MuscleRole,
} from '../../entities/exercise/types';

export interface LibraryMuscle {
  group: MuscleGroup;
  role: MuscleRole;
}

export interface ExerciseLibraryItem {
  exercise: Exercise;
  muscles: LibraryMuscle[];
  equipment: Equipment[];
  coverFileId: UUID | null;
}

export type ExerciseSortOrder =
  | 'NAME_ASC'
  | 'NAME_DESC';

export interface ExerciseLibraryFilters {
  search: string;
  activityType: ActivityType | 'ALL';
  muscleGroupId: UUID | null;
  equipmentId: UUID | null;
  includeArchived: boolean;
  sortOrder: ExerciseSortOrder;
}

export const DEFAULT_LIBRARY_FILTERS:
  ExerciseLibraryFilters = {
    search: '',
    activityType: 'ALL',
    muscleGroupId: null,
    equipmentId: null,
    includeArchived: false,
    sortOrder: 'NAME_ASC',
  };
