
import type { UUID } from '../base';

import type {
  ActivityType,
  LoadType,
  WeightMode,
} from '../exercise/types';

import type {
  SetupParameter,
} from '../exercise/setup';


export interface ExerciseSnapshot {
  name: string;

  activityType: ActivityType;
  loadType: LoadType;
  weightMode: WeightMode | null;

  isUnilateral: boolean;

  defaultRestSec: number;

  progressionEnabled: boolean;
  weightIncrementKg: number | null;
}


export interface SetupSnapshot {
  name: string;

  equipmentId: UUID | null;
  equipmentName: string | null;

  manufacturer: string | null;
  model: string | null;

  parameters: SetupParameter[];

  instructions: string;
  notes: string;

  barWeightKg: number | null;
}
