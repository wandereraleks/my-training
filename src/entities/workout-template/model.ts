
import type {
  OwnedEntity,
  UUID,
} from '../base';

import type {
  WorkoutType,
} from '../workout-types';

import type {
  BlockType,
  SetType,
  ExerciseSide,
  IntervalPhase,
} from './types';

import type {
  ExerciseSnapshot,
  SetupSnapshot,
} from './snapshots';


export interface WorkoutTemplate extends OwnedEntity {
  currentVersionId: UUID;

  isArchived: boolean;
}


export interface TemplateVersion extends OwnedEntity {
  templateId: UUID;

  versionNumber: number;

  name: string;
  workoutType: WorkoutType;
  description: string;

  changeReason: string;
}


export interface TemplateBlock extends OwnedEntity {
  templateVersionId: UUID;

  name: string;
  blockType: BlockType;

  sortOrder: number;

  rounds: number;

  restBetweenExercisesSec: number | null;
  restBetweenRoundsSec: number | null;
  restAfterBlockSec: number | null;
}


export interface TemplateExercise extends OwnedEntity {
  blockId: UUID;

  exerciseId: UUID;
  setupId: UUID | null;

  exerciseSnapshot: ExerciseSnapshot;
  setupSnapshot: SetupSnapshot | null;

  sortOrder: number;

  restOverrideSec: number | null;

  notes: string;
}


export interface TemplateSet extends OwnedEntity {
  templateExerciseId: UUID;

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

  restOverrideSec: number | null;
}
