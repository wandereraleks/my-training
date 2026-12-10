import type {
  Workout,
  WorkoutBlock,
  WorkoutExercise,
  PlannedSet,
  ActualSet,
  ExerciseReplacement,
} from './model';

export interface WorkoutProgress {
  plannedSetCount: number;
  completedPlannedSetCount: number;
  actualSetCount: number;
  completedActualSetCount: number;
  skippedActualSetCount: number;
  extraCompletedSetCount: number;

  standaloneBlockCount: number;
  completedStandaloneBlockCount: number;
  skippedStandaloneBlockCount: number;

  plannedItemCount: number;
  completedPlannedItemCount: number;

  completionPercent: number;
}

export interface WorkoutListItem {
  workout: Workout;
  blockCount: number;
  exerciseCount: number;
  progress: WorkoutProgress;
}

export interface WorkoutExerciseDetails {
  exercise: WorkoutExercise;
  plannedSets: PlannedSet[];
  actualSets: ActualSet[];
}

export interface WorkoutBlockDetails {
  block: WorkoutBlock;
  exercises: WorkoutExerciseDetails[];
}

export interface WorkoutDetails {
  workout: Workout;
  blocks: WorkoutBlockDetails[];
  replacements: ExerciseReplacement[];
  progress: WorkoutProgress;
}
