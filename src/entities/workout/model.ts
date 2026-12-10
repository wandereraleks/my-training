import type { WorkoutBlockStatus } from './types';
import type { DistanceMode } from './cardio-calculation';
import type {
  OwnedEntity,
  UUID,
  ISODateTime,
} from '../base';

import type {
  WorkoutType,
  WorkoutStatus,
} from '../workout-types';

import type {
  BlockType,
  SetType,
  ExerciseSide,
  IntervalPhase,
} from '../workout-template/types';

import type {
  ExerciseSnapshot,
  SetupSnapshot,
} from '../workout-template/snapshots';

import type {
  WorkoutExerciseStatus,
  ActualSetStatus,
  WorkoutExerciseOrigin,
} from './types';

export interface Workout extends OwnedEntity {
  templateVersionId: UUID;
  name: string;
  workoutType: WorkoutType;
  workoutDate: string;
  status: WorkoutStatus;
  startedAt: ISODateTime | null;
  finishedAt: ISODateTime | null;
}

export interface WorkoutBlock extends OwnedEntity {
  status: WorkoutBlockStatus | null;
  completedAt: ISODateTime | null;

  workoutId: UUID;
  templateBlockId: UUID;
  name: string;
  blockType: BlockType;
  sortOrder: number;
  rounds: number;
}

export interface WorkoutExercise extends OwnedEntity {
  workoutBlockId: UUID;
  templateExerciseId: UUID | null;

  exerciseId: UUID;
  setupId: UUID | null;

  exerciseSnapshot: ExerciseSnapshot;
  setupSnapshot: SetupSnapshot | null;

  plannedSortOrder: number | null;
  sortOrder: number;

  origin: WorkoutExerciseOrigin;
  status: WorkoutExerciseStatus;
}

export interface PlannedSet extends OwnedEntity {
  workoutExerciseId: UUID;
  templateSetId: UUID;

  setNumber: number;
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
}

export interface ActualSet extends OwnedEntity {
  workoutExerciseId: UUID;
  plannedSetId: UUID | null;

  setNumber: number;
  roundNumber: number | null;
  pairNumber: number | null;

  setType: SetType;
  side: ExerciseSide;
  intervalPhase: IntervalPhase | null;

  actualWeightKg: number | null;
  weightUnitCount: number | null;

  actualReps: number | null;
  actualDurationSec: number | null;
  actualDistanceM: number | null;
  distanceMode?: DistanceMode;
  actualSpeedKmh: number | null;
  actualInclinePct: number | null;

  status: ActualSetStatus;
  completedAt: ISODateTime | null;
}

export interface ExerciseReplacement extends OwnedEntity {
  workoutId: UUID;
  originalExerciseId: UUID;
  replacementExerciseId: UUID;
}
