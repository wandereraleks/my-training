
import type {
  Exercise,
  MuscleGroup,
  Equipment,
} from '../../entities/exercise/model';

import type {
  MuscleRole,
} from '../../entities/exercise/types';

export interface ExerciseDetailsMuscle {
  group: MuscleGroup;
  role: MuscleRole;
}

export interface ExerciseDetailsData {
  exercise: Exercise;
  muscles: ExerciseDetailsMuscle[];
  equipment: Equipment[];
}

export type ExerciseDetailsTab =
  | 'TECHNIQUE'
  | 'MUSCLES'
  | 'SETUP'
  | 'ALTERNATIVES';
