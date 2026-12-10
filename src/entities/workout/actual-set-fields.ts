import type {
  ActualSet,
} from './model';

import type {
  ActualSetNumericInput,
} from './inputs';

import type {
  SetContext,
} from '../../features/template-sets/types';

import {
  getSetFieldVisibility,
} from '../../features/template-sets/set.config';

import {
  IntervalPhase,
} from '../workout-template/types';

export const ACTUAL_SET_FIELDS = [
  'actualWeightKg',
  'weightUnitCount',
  'actualReps',
  'actualDurationSec',
  'actualDistanceM',
  'actualSpeedKmh',
  'actualInclinePct',
] as const;

export type ActualSetField =
  typeof ACTUAL_SET_FIELDS[number];

export function getActualSetFieldVisibility(
  context: SetContext,
  intervalPhase: ActualSet['intervalPhase'],
): Record<ActualSetField, boolean> {
  const visibility =
    getSetFieldVisibility(context);

  if (intervalPhase === IntervalPhase.RECOVERY) {
    return {
      actualWeightKg: false,
      weightUnitCount: false,
      actualReps: false,
      actualDurationSec: true,
      actualDistanceM: false,
      actualSpeedKmh: false,
      actualInclinePct: false,
    };
  }

  return {
    actualWeightKg: visibility.weight,
    weightUnitCount: visibility.weightUnitCount,
    actualReps: visibility.repetitions,
    actualDurationSec: visibility.duration,
    actualDistanceM: visibility.distance,
    actualSpeedKmh: visibility.speed,
    actualInclinePct: visibility.incline,
  };
}

export function sanitizeActualSetUpdate(
  input: ActualSetNumericInput,
): ActualSetNumericInput {
  const result: ActualSetNumericInput = {};

  for (const key of Object.keys(input)) {
    if (
      !ACTUAL_SET_FIELDS.includes(
        key as ActualSetField,
      )
    ) {
      throw new Error(
        `Недопустимый параметр подхода: ${key}.`,
      );
    }
  }

  for (const field of ACTUAL_SET_FIELDS) {
    const value = input[field];

    if (value !== undefined) {
      result[field] = value;
    }
  }

  return result;
}

export function assertCompatibleActualSetFields(
  input: ActualSetNumericInput,
  context: SetContext,
  intervalPhase: ActualSet['intervalPhase'],
): void {
  const visibility =
    getActualSetFieldVisibility(
      context,
      intervalPhase,
    );

  for (const field of ACTUAL_SET_FIELDS) {
    const value = input[field];

    if (
      value !== undefined &&
      value !== null &&
      !visibility[field]
    ) {
      throw new Error(
        `Параметр ${field} недоступен для этого подхода.`,
      );
    }
  }
}
