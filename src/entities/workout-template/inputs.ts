
import type { UUID } from '../base';

import type {
  WorkoutType,
} from '../workout-types';

import type {
  BlockType,
  SetType,
  ExerciseSide,
  IntervalPhase,
} from './types';


export interface TemplateSetInput {
  roundNumber: number | null;
  pairNumber: number | null;

  setType: SetType;
  side: ExerciseSide;

  intervalPhase: IntervalPhase | null;

  plannedWeightKg: number | null;
  weightUnitCount: number | null;

  repsMin: number | null;
  repsMax: number | null;

  durationSec: number | null;
  distanceM: number | null;

  speedKmh: number | null;
  inclinePct: number | null;

  restOverrideSec: number | null;
}


export interface TemplateExerciseInput {
  sourceTemplateExerciseId?: UUID;

  exerciseId: UUID;
  setupId: UUID | null;

  refreshExerciseSnapshot?: boolean;
  refreshSetupSnapshot?: boolean;

  restOverrideSec: number | null;

  notes: string;

  sets: TemplateSetInput[];
}


export interface TemplateBlockInput {
  name: string;

  blockType: BlockType;

  rounds: number;

  restBetweenExercisesSec: number | null;
  restBetweenRoundsSec: number | null;
  restAfterBlockSec: number | null;

  exercises: TemplateExerciseInput[];
}


export interface WorkoutTemplateInput {
  name: string;
  workoutType: WorkoutType;
  description: string;

  blocks: TemplateBlockInput[];
}


export interface CreateWorkoutTemplateInput
  extends WorkoutTemplateInput {
  changeReason?: string;
}


export interface UpdateWorkoutTemplateInput
  extends WorkoutTemplateInput {
  expectedVersionId: UUID;

  changeReason?: string;
}


export interface CopyWorkoutTemplateInput {
  name?: string;
  sourceVersionId?: UUID;
}
