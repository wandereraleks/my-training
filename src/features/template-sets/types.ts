
import type { TemplateSetInput } from '../../entities/workout-template/inputs';
import type {
  ExerciseSnapshot,
  SetupSnapshot,
} from '../../entities/workout-template/snapshots';
import type { BlockType } from '../../entities/workout-template/types';

export type SetDraft = {
  draftId: string;
  sets: TemplateSetInput[];
};

export type SetContext = {
  exercise: ExerciseSnapshot;
  setup: SetupSnapshot | null;
  blockType: BlockType;
  rounds: number;
};

export type RepetitionMode = 'FIXED' | 'RANGE';

export type SetFieldVisibility = {
  weight: boolean;
  weightUnitCount: boolean;
  repetitions: boolean;
  duration: boolean;
  distance: boolean;
  speed: boolean;
  incline: boolean;
  intervalPhase: boolean;
};

export type SetValidationIssue = {
  draftId: string;
  setIndex: number | null;
  field: keyof TemplateSetInput | 'group';
  message: string;
};

export type WeightSummary = {
  kind:
    | 'TOTAL'
    | 'PER_HAND'
    | 'PER_SIDE'
    | 'STACK'
    | 'ASSISTED'
    | 'NONE';

  totalKg: number | null;
  platesKg: number | null;
  barWeightKg: number | null;
  label: string;
};
