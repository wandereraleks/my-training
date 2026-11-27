
import {
  ActivityType,
  LoadType,
  WeightMode,
} from '../../entities/exercise/types';

import type {
  CreateExerciseInput,
} from '../../entities/exercise/model';

export const DEFAULT_EXERCISE_VALUES:
  CreateExerciseInput = {
    name: '',
    activityType: ActivityType.STRENGTH,
    loadType: LoadType.EXTERNAL_WEIGHT,
    weightMode: WeightMode.TOTAL,
    description: '',
    technique: '',
    commonMistakes: '',
    personalNotes: '',
    isUnilateral: false,
    defaultRestSec: 60,
    weightIncrementKg: null,
    progressionEnabled: false,
  };

export const ACTIVITY_OPTIONS = [
  {
    value: ActivityType.STRENGTH,
    label: 'Силовое упражнение',
  },
  {
    value: ActivityType.CARDIO,
    label: 'Кардио',
  },
  {
    value: ActivityType.STRETCHING,
    label: 'Растяжка',
  },
  {
    value: ActivityType.MOBILITY,
    label: 'Мобильность',
  },
  {
    value: ActivityType.WARMUP,
    label: 'Разминка',
  },
];

export const LOAD_OPTIONS = [
  {
    value: LoadType.EXTERNAL_WEIGHT,
    label: 'Внешний вес',
  },
  {
    value: LoadType.BODYWEIGHT,
    label: 'Собственный вес',
  },
  {
    value: LoadType.ASSISTED,
    label: 'С противовесом',
  },
  {
    value: LoadType.TIME,
    label: 'Время',
  },
  {
    value: LoadType.DISTANCE,
    label: 'Дистанция',
  },
  {
    value: LoadType.NONE,
    label: 'Без измерения нагрузки',
  },
];

export const WEIGHT_MODE_OPTIONS = [
  {
    value: WeightMode.TOTAL,
    label: 'Общий вес',
  },
  {
    value: WeightMode.PER_HAND,
    label: 'Вес одной гантели',
  },
  {
    value: WeightMode.PER_SIDE,
    label: 'Вес дисков на одну сторону',
  },
  {
    value: WeightMode.STACK,
    label: 'Вес на стеке тренажёра',
  },
];

export const REST_PRESETS = [
  30,
  60,
  90,
  120,
  180,
];
