
import {
  LoadType,
  WeightMode,
} from '../../../entities/exercise/types';

import type { TemplateSetInput } from '../../../entities/workout-template/inputs';

import type { SetContext } from '../types';

import { getSetFieldVisibility } from '../set.config';

import { getWeightSummary } from '../set.utils';

import SetNumberInput from './SetNumberInput';

type WeightInputProps = {
  set: TemplateSetInput;
  context: SetContext;
  disabled?: boolean;
  onChange: (
    patch: Partial<
      Pick<
        TemplateSetInput,
        'plannedWeightKg' | 'weightUnitCount'
      >
    >,
  ) => void;
};

function getWeightLabel(
  context: SetContext,
): string {
  const { exercise } = context;

  if (exercise.loadType === LoadType.ASSISTED) {
    return 'Противовес, кг';
  }

  switch (exercise.weightMode) {
    case WeightMode.PER_HAND:
      return 'Вес одной гантели, кг';

    case WeightMode.PER_SIDE:
      return 'Вес блинов на сторону, кг';

    case WeightMode.STACK:
      return 'Вес стека, кг';

    default:
      return 'Общий вес, кг';
  }
}

function formatWeight(value: number): string {
  return new Intl.NumberFormat('ru-RU', {
    maximumFractionDigits: 3,
  }).format(value);
}

export default function WeightInput({
  set,
  context,
  disabled = false,
  onChange,
}: WeightInputProps) {
  const fields = getSetFieldVisibility(context);

  if (!fields.weight) {
    return null;
  }

  const summary = getWeightSummary(
    set,
    context,
  );

  return (
    <div className="set-weight-input">
      <SetNumberInput
        label={getWeightLabel(context)}
        value={set.plannedWeightKg}
        min={0}
        disabled={disabled}
        placeholder="Не задан"
        onChange={value =>
          onChange({
            plannedWeightKg: value,
          })
        }
      />

      {fields.weightUnitCount && (
        <SetNumberInput
          label="Количество гантелей"
          value={set.weightUnitCount}
          min={1}
          integer
          disabled={disabled}
          onChange={value =>
            onChange({
              weightUnitCount: value,
            })
          }
        />
      )}

      {summary.kind === 'PER_HAND' &&
        summary.totalKg !== null && (
          <div className="set-weight-summary">
            Общий вес:{' '}
            <strong>
              {formatWeight(summary.totalKg)} кг
            </strong>
          </div>
        )}

      {summary.kind === 'PER_SIDE' && (
        <div className="set-weight-summary">
          <span>
            Вес блинов:{' '}
            {formatWeight(summary.platesKg ?? 0)} кг
          </span>

          <span>
            Вес грифа:{' '}
            {summary.barWeightKg === null
              ? 'неизвестен'
              : `${formatWeight(summary.barWeightKg)} кг`}
          </span>

          <strong>
            Общий вес:{' '}
            {summary.totalKg === null
              ? `${formatWeight(summary.platesKg ?? 0)} кг + гриф`
              : `${formatWeight(summary.totalKg)} кг`}
          </strong>
        </div>
      )}

      {summary.kind === 'ASSISTED' && (
        <span className="set-field-hint">
          Противовес уменьшает нагрузку.
          Он не является дополнительным весом.
        </span>
      )}

      {summary.kind === 'STACK' && (
        <span className="set-field-hint">
          Номинальное значение на стеке тренажёра.
        </span>
      )}
    </div>
  );
}
