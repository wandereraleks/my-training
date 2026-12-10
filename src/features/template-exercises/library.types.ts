
import type {
  UUID,
} from '../../entities/base';

import type {
  Exercise,
} from '../../entities/exercise/model';

import type {
  ExerciseSetup,
} from '../../entities/exercise/setup';

export interface TemplateExerciseLibraryItem {
  exercise: Exercise;
  setups: ExerciseSetup[];
  coverFileId: UUID | null;
  alternativeIds: UUID[];
}

export interface TemplateExerciseLibraryData {
  items: TemplateExerciseLibraryItem[];
}
