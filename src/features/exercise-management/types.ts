
import type { UUID } from '../../entities/base';

import type {
  CreateExerciseInput,
  Exercise,
} from '../../entities/exercise/model';

import type {
  MuscleAssignment,
} from '../../db/repositories/exercise-relations.repository';

export interface SaveExerciseInput {
  exercise: CreateExerciseInput;
  muscles: MuscleAssignment[];
  equipmentIds: UUID[];
}

export interface ExerciseEditorData {
  exercise: Exercise;
  muscles: MuscleAssignment[];
  equipmentIds: UUID[];
}
