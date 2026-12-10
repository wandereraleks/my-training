
import type {
  TemplateExerciseInput,
} from '../../entities/workout-template/inputs';

export interface TemplateExerciseDraft {
  draftId: string;
  exercise: TemplateExerciseInput;
}

export type ExercisePickerMode =
  | 'ADD'
  | 'REPLACE';

export interface ExercisePickerState {
  mode: ExercisePickerMode;
  targetDraftId: string | null;
}
