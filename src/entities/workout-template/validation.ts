
import { WorkoutType } from '../workout-types';

import {
  BlockType,
  SetType,
  ExerciseSide,
  IntervalPhase,
} from './types';

import type {
  WorkoutTemplateInput,
  CreateWorkoutTemplateInput,
  UpdateWorkoutTemplateInput,
  TemplateSetInput,
} from './inputs';

function assert(
  condition: boolean,
  message: string,
): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

function validateNumber(
  value: number | null,
  field: string,
  minimum = 0,
  integer = false,
): void {
  if (value === null) return;

  assert(
    Number.isFinite(value) &&
      value >= minimum &&
      (!integer || Number.isInteger(value)),
    `Некорректное значение: ${field}`,
  );
}

function validateSet(set: TemplateSetInput): void {
  assert(
    Object.values(SetType).includes(set.setType),
    'Некорректный тип подхода',
  );

  assert(
    Object.values(ExerciseSide).includes(set.side),
    'Некорректная сторона',
  );

  assert(
    set.intervalPhase === null ||
      Object.values(IntervalPhase).includes(set.intervalPhase),
    'Некорректная фаза интервала',
  );

  validateNumber(set.roundNumber, 'Номер раунда', 1, true);
  validateNumber(set.pairNumber, 'Номер пары', 1, true);
  validateNumber(set.plannedWeightKg, 'Вес');
  validateNumber(set.weightUnitCount, 'Количество единиц веса', 1, true);
  validateNumber(set.repsMin, 'Минимум повторений', 1, true);
  validateNumber(set.repsMax, 'Максимум повторений', 1, true);
  validateNumber(set.durationSec, 'Длительность', 1, true);
  validateNumber(set.distanceM, 'Дистанция');
  validateNumber(set.speedKmh, 'Скорость');
  validateNumber(set.inclinePct, 'Наклон');
  validateNumber(set.restOverrideSec, 'Отдых', 0, true);

  assert(
    (set.repsMin === null) === (set.repsMax === null),
    'Необходимо указать обе границы повторений',
  );

  if (set.repsMin !== null && set.repsMax !== null) {
    assert(
      set.repsMin <= set.repsMax,
      'Минимум повторений превышает максимум',
    );
  }
}

export function validateTemplate(
  input: WorkoutTemplateInput,
  isUpdate = false,
): void {
  assert(
    input.name.trim().length > 0,
    'Введите название шаблона',
  );

  assert(
    Object.values(WorkoutType).includes(input.workoutType),
    'Некорректный тип тренировки',
  );

  const sourceIds = new Set<string>();

  for (const block of input.blocks) {
    assert(
      Object.values(BlockType).includes(block.blockType),
      'Некорректный тип блока',
    );

    assert(
      Number.isInteger(block.rounds) && block.rounds >= 1,
      'Количество раундов должно быть положительным целым числом',
    );

    validateNumber(
      block.restBetweenExercisesSec,
      'Отдых между упражнениями', 0, true,
    );

    validateNumber(
      block.restBetweenRoundsSec,
      'Отдых между раундами', 0, true,
    );

    validateNumber(
      block.restAfterBlockSec,
      'Отдых после блока', 0, true,
    );

    const isRoundBlock =
      block.blockType === BlockType.CIRCUIT ||
      block.blockType === BlockType.SUPERSET ||
      block.blockType === BlockType.INTERVAL;

    assert(
      isRoundBlock || block.rounds === 1,
      'Для данного типа блока допустим только один раунд',
    );

    assert(
      block.blockType !== BlockType.SUPERSET ||
        block.exercises.length <= 2,
      'Суперсет не может содержать больше двух упражнений',
    );

    for (const exercise of block.exercises) {
      assert(
        Boolean(exercise.exerciseId),
        'Не выбрано упражнение',
      );

      const sourceId = exercise.sourceTemplateExerciseId;

      if (sourceId !== undefined) {
        assert(
          isUpdate,
          'Новый шаблон не может ссылаться на предыдущую версию',
        );

        assert(
          !sourceIds.has(sourceId),
          'Упражнение предыдущей версии использовано повторно',
        );

        sourceIds.add(sourceId);
      }

      validateNumber(
        exercise.restOverrideSec,
        'Отдых после подхода', 0, true,
      );

      for (const set of exercise.sets) {
        validateSet(set);

        assert(
          isRoundBlock || set.roundNumber === null,
          'Номер раунда недопустим для данного блока',
        );

        assert(
          set.roundNumber === null ||
            set.roundNumber <= block.rounds,
          'Номер раунда превышает количество раундов блока',
        );

        assert(
          block.blockType === BlockType.INTERVAL ||
            set.intervalPhase === null,
          'Фаза интервала допустима только в интервальном блоке',
        );
      }
    }
  }
}

export function validateCreateTemplate(
  input: CreateWorkoutTemplateInput,
): void {
  validateTemplate(input);
}

export function validateUpdateTemplate(
  input: UpdateWorkoutTemplateInput,
): void {
  assert(
    Boolean(input.expectedVersionId),
    'Не указана исходная версия шаблона',
  );

  validateTemplate(input, true);
}
