
import {
  ActivityType,
  LoadType,
  WeightMode,
} from '../../entities/exercise/types';

import {
  BlockType,
  SetType,
  IntervalPhase,
} from '../../entities/workout-template/types';

import type {
  SetContext,
  SetFieldVisibility,
} from './types';

export const SET_TYPE_OPTIONS = [
  {
    value: SetType.WARMUP,
    label: 'Разминочный',
  },
  {
    value: SetType.WORKING,
    label: 'Рабочий',
  },
] as const;

export const INTERVAL_PHASE_OPTIONS = [
  {
    value: IntervalPhase.WORK,
    label: 'Работа',
  },
  {
    value: IntervalPhase.RECOVERY,
    label: 'Восстановление',
  },
] as const;

export const REST_PRESETS = [
  0, 30, 60, 90, 120, 180,
] as const;

export const DEFAULT_REPETITIONS = 12;
export const DEFAULT_DURATION_SEC = 30;
export const DEFAULT_WEIGHT_UNIT_COUNT = 2;

export function isRoundBasedBlock(
  blockType: BlockType,
): boolean {
  return (
    blockType === BlockType.CIRCUIT ||
    blockType === BlockType.SUPERSET ||
    blockType === BlockType.INTERVAL
  );
}

export function supportsWeight(
  context: SetContext,
): boolean {
  return (
    context.exercise.loadType ===
      LoadType.EXTERNAL_WEIGHT ||
    context.exercise.loadType ===
      LoadType.ASSISTED
  );
}

export function getSetFieldVisibility(
  context: SetContext,
): SetFieldVisibility {
  const { exercise, blockType } = context;

  const isCardio =
    exercise.activityType === ActivityType.CARDIO;

  const isInterval =
    blockType === BlockType.INTERVAL;

  const weight = supportsWeight(context);

  return {
    weight,

    weightUnitCount:
      weight &&
      exercise.weightMode === WeightMode.PER_HAND,

    repetitions:
      exercise.loadType === LoadType.EXTERNAL_WEIGHT ||
      exercise.loadType === LoadType.BODYWEIGHT ||
      exercise.loadType === LoadType.ASSISTED ||
      (
        !isCardio &&
        exercise.loadType === LoadType.NONE
      ),

    duration:
      isCardio ||
      isInterval ||
      exercise.loadType === LoadType.TIME ||
      exercise.activityType === ActivityType.STRETCHING ||
      exercise.activityType === ActivityType.MOBILITY ||
      exercise.activityType === ActivityType.WARMUP,

    distance:
      isCardio ||
      exercise.loadType === LoadType.DISTANCE,

    speed: isCardio,

    incline: isCardio,

    intervalPhase: isInterval,
  };
}
