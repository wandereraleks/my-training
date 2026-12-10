import type { ActualSet } from './model';

import type {
  ActualSetNumericInput,
} from './inputs';

import type {
  ExerciseSnapshot,
} from '../workout-template/snapshots';

import {
  LoadType,
  WeightMode,
} from '../exercise/types';

import {
  IntervalPhase,
} from '../workout-template/types';

export interface ActualSetValidationIssue {
  field: keyof ActualSetNumericInput;
  message: string;
}

export interface ActualSetValidationResult {
  isValid: boolean;
  errors: ActualSetValidationIssue[];
}

type ActualSetValues = Pick<
  ActualSet,
  | 'actualWeightKg'
  | 'weightUnitCount'
  | 'actualReps'
  | 'actualDurationSec'
  | 'actualDistanceM'
  | 'actualSpeedKmh'
  | 'actualInclinePct'
>;

interface NumericRule {
  field: keyof ActualSetValues;
  label: string;
  min?: number;
  integer?: boolean;
}

const NUMERIC_RULES: NumericRule[] = [
  {
    field: 'actualWeightKg',
    label: 'Вес',
    min: 0,
  },
  {
    field: 'weightUnitCount',
    label: 'Количество единиц веса',
    min: 1,
    integer: true,
  },
  {
    field: 'actualReps',
    label: 'Повторения',
    min: 0,
    integer: true,
  },
  {
    field: 'actualDurationSec',
    label: 'Длительность',
    min: 0,
    integer: true,
  },
  {
    field: 'actualDistanceM',
    label: 'Дистанция',
    min: 0,
  },
  {
    field: 'actualSpeedKmh',
    label: 'Скорость',
    min: 0,
  },
  {
    field: 'actualInclinePct',
    label: 'Наклон',
  },
];

function createResult(
  errors: ActualSetValidationIssue[],
): ActualSetValidationResult {
  return {
    isValid: errors.length === 0,
    errors,
  };
}

function isPositive(
  value: number | null,
): boolean {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value > 0
  );
}

export function validateActualSetValues(
  values: ActualSetNumericInput,
): ActualSetValidationResult {
  const errors: ActualSetValidationIssue[] = [];

  for (const rule of NUMERIC_RULES) {
    const value = values[rule.field];

    if (value === undefined || value === null) {
      continue;
    }

    if (
      typeof value !== 'number' ||
      !Number.isFinite(value)
    ) {
      errors.push({
        field: rule.field,
        message: `${rule.label}: укажите корректное число.`,
      });

      continue;
    }

    if (
      rule.min !== undefined &&
      value < rule.min
    ) {
      errors.push({
        field: rule.field,
        message:
          `${rule.label}: значение должно быть не меньше ${rule.min}.`,
      });
    }

    if (
      rule.integer &&
      !Number.isInteger(value)
    ) {
      errors.push({
        field: rule.field,
        message:
          `${rule.label}: требуется целое число.`,
      });
    }
  }

  return createResult(errors);
}

export function validateActualSetCompletion(
  set: ActualSet,
  exercise: ExerciseSnapshot,
): ActualSetValidationResult {
  const numericValidation =
    validateActualSetValues(set);

  const errors = [...numericValidation.errors];

  if (!numericValidation.isValid) {
    return createResult(errors);
  }

  function requireField(
    condition: boolean,
    field: keyof ActualSetNumericInput,
    message: string,
  ) {
    if (!condition) {
      errors.push({ field, message });
    }
  }

  if (
    set.intervalPhase === IntervalPhase.RECOVERY
  ) {
    requireField(
      isPositive(set.actualDurationSec),
      'actualDurationSec',
      'Укажите длительность восстановления.',
    );

    return createResult(errors);
  }

  const hasReps =
    isPositive(set.actualReps);

  const hasDuration =
    isPositive(set.actualDurationSec);

  const hasRepsOrDuration =
    hasReps || hasDuration;

  switch (exercise.loadType) {
    case LoadType.EXTERNAL_WEIGHT:
    case LoadType.ASSISTED: {
      requireField(
        set.actualWeightKg !== null &&
        Number.isFinite(set.actualWeightKg) &&
        set.actualWeightKg >= 0,
        'actualWeightKg',
        'Укажите фактический вес.',
      );

      requireField(
        hasRepsOrDuration,
        'actualReps',
        'Укажите повторения или длительность.',
      );

      if (
        exercise.weightMode === WeightMode.PER_HAND
      ) {
        requireField(
          isPositive(set.weightUnitCount),
          'weightUnitCount',
          'Укажите количество гантелей.',
        );
      }

      break;
    }

    case LoadType.BODYWEIGHT:
    case LoadType.NONE: {
      requireField(
        hasRepsOrDuration,
        'actualReps',
        'Укажите повторения или длительность.',
      );

      break;
    }

    case LoadType.TIME: {
      requireField(
        hasDuration,
        'actualDurationSec',
        'Укажите фактическую длительность.',
      );

      break;
    }

    case LoadType.DISTANCE: {
      requireField(
        isPositive(set.actualDistanceM),
        'actualDistanceM',
        'Укажите фактическую дистанцию.',
      );

      break;
    }

    default: {
      errors.push({
        field: 'actualReps',
        message: 'Неизвестный тип нагрузки.',
      });
    }
  }

  return createResult(errors);
}

export function assertValidActualSetValues(
  values: ActualSetNumericInput,
): void {
  const result =
    validateActualSetValues(values);

  if (!result.isValid) {
    throw new Error(
      result.errors
        .map(error => error.message)
        .join('\n'),
    );
  }
}

export function assertValidActualSetCompletion(
  set: ActualSet,
  exercise: ExerciseSnapshot,
): void {
  const result =
    validateActualSetCompletion(set, exercise);

  if (!result.isValid) {
    throw new Error(
      result.errors
        .map(error => error.message)
        .join('\n'),
    );
  }
}
