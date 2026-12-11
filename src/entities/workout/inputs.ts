import type {
  WorkoutFinishAssessment,
} from './finish-policy';

import type { DistanceMode } from './cardio-calculation';
import type { UUID } from '../base';

import type {
  SetType,
  ExerciseSide,
  IntervalPhase,
} from '../workout-template/types';

import type { ActualSet } from './model';

export interface CreateWorkoutInput {
  templateVersionId: UUID;
  workoutDate: string;
}

export type ActualSetNumericInput = Partial<
  Pick<
    ActualSet,
    | 'actualWeightKg'
    | 'weightUnitCount'
    | 'actualReps'
    | 'actualDurationSec'
    | 'actualDistanceM'
    | 'actualSpeedKmh'
    | 'actualInclinePct'
  >
>;

export interface AddActualSetInput {
  workoutExerciseId: UUID;

  roundNumber: number | null;
  pairNumber: number | null;

  setType: SetType;
  side: ExerciseSide;
  intervalPhase: IntervalPhase | null;

  actualWeightKg?: number | null;
  weightUnitCount?: number | null;

  actualReps?: number | null;
  actualDurationSec?: number | null;
  actualDistanceM?: number | null;
  actualSpeedKmh?: number | null;
  actualInclinePct?: number | null;
}

export interface AddWorkoutExerciseInput {
  workoutBlockId: UUID;
  exerciseId: UUID;
  setupId: UUID | null;
  roundNumber?: number | null;
}

export interface ReplaceWorkoutExerciseInput {
  workoutExerciseId: UUID;
  replacementExerciseId: UUID;
  setupId: UUID | null;
}

export interface ReorderWorkoutExercisesInput {
  workoutBlockId: UUID;
  workoutExerciseIds: UUID[];
}

export interface FinishWorkoutInput {
  expectedAssessment?: WorkoutFinishAssessment;
  confirmPartial?: boolean;
}


export type UpdateActualSetInput =
  ActualSetNumericInput & {
    distanceMode?: DistanceMode;
  };
