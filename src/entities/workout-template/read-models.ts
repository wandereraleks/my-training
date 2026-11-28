
import type {
  WorkoutTemplate,
  TemplateVersion,
  TemplateBlock,
  TemplateExercise,
  TemplateSet,
} from './model';

export interface WorkoutTemplateListItem {
  template: WorkoutTemplate;
  currentVersion: TemplateVersion;
  blockCount: number;
  exerciseCount: number;
  setCount: number;
}

export interface TemplateExerciseDetails {
  exercise: TemplateExercise;
  sets: TemplateSet[];
}

export interface TemplateBlockDetails {
  block: TemplateBlock;
  exercises: TemplateExerciseDetails[];
}

export interface WorkoutTemplateDetails {
  template: WorkoutTemplate;
  version: TemplateVersion;
  blocks: TemplateBlockDetails[];
}
