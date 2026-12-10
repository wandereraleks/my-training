import CardioDistanceField
  from './CardioDistanceField';

import {
  supportsAutoDistance,
} from '../../../entities/workout/cardio-availability';

import type {
  ActualSet,
} from '../../../entities/workout/model';

import type {
  UpdateActualSetInput,
} from '../../../entities/workout/inputs';

import type {
  SetContext,
} from '../../template-sets/types';

import {
  WeightMode,
  LoadType,
} from '../../../entities/exercise/types';

import {
  getActualSetFieldVisibility,
} from '../../../entities/workout/actual-set-fields';

import ActualNumberInput from './ActualNumberInput';
import ActualDurationInput from './ActualDurationInput';
import ActualDistanceInput from './ActualDistanceInput';

interface Props {
  set: ActualSet;
  context: SetContext;
  disabled?: boolean;
  onChange: (
    input: UpdateActualSetInput,
  ) => Promise<void>;
}

export default function ActualSetFields({
  set,
  context,
  disabled = false,
  onChange,
}: Props) {
  const visibility = getActualSetFieldVisibility(
    context,
    set.intervalPhase,
  );

  const snapshot = context.exercise;

  const weightStep =
    snapshot.weightIncrementKg ?? 2.5;

  let weightLabel = 'Вес, кг';

  if (snapshot.loadType === LoadType.ASSISTED) {
    weightLabel = 'Противовес, кг';
  } else if (snapshot.weightMode === WeightMode.PER_HAND) {
    weightLabel = 'Вес одной гантели, кг';
  } else if (snapshot.weightMode === WeightMode.PER_SIDE) {
    weightLabel = 'Вес на сторону, кг';
  } else if (snapshot.weightMode === WeightMode.STACK) {
    weightLabel = 'Вес блока, кг';
  }

  return (
    <div className="actual-set-fields">
      {visibility.actualWeightKg && (
        <ActualNumberInput
          label={weightLabel}
          value={set.actualWeightKg}
          step={weightStep}
          min={0}
          disabled={disabled}
          onChange={value =>
            onChange({ actualWeightKg: value })
          }
        />
      )}

      {visibility.weightUnitCount && (
        <ActualNumberInput
          label="Количество гантелей"
          value={set.weightUnitCount}
          min={1}
          integer
          disabled={disabled}
          onChange={value =>
            onChange({ weightUnitCount: value })
          }
        />
      )}

      {visibility.actualReps && (
        <ActualNumberInput
          label="Повторения"
          value={set.actualReps}
          min={0}
          integer
          disabled={disabled}
          onChange={value =>
            onChange({ actualReps: value })
          }
        />
      )}

      {visibility.actualDurationSec && (
        <ActualDurationInput
          value={set.actualDurationSec}
          disabled={disabled}
          onChange={value =>
            onChange({ actualDurationSec: value })
          }
        />
      )}

      {visibility.actualDistanceM && (
        supportsAutoDistance(
          context,
          set.intervalPhase,
        ) ? (
          <CardioDistanceField
            set={set}
            disabled={disabled}
            onChange={onChange}
          />
        ) : (
          <ActualDistanceInput
            value={set.actualDistanceM}
            disabled={disabled}
            onChange={value =>
              onChange({ actualDistanceM: value })
            }
          />
        )
      )}

      {visibility.actualSpeedKmh && (
        <ActualNumberInput
          label="Скорость, км/ч"
          value={set.actualSpeedKmh}
          step={0.1}
          min={0}
          disabled={disabled}
          onChange={value =>
            onChange({ actualSpeedKmh: value })
          }
        />
      )}

      {visibility.actualInclinePct && (
        <ActualNumberInput
          label="Наклон, %"
          value={set.actualInclinePct}
          step={0.5}
          disabled={disabled}
          onChange={value =>
            onChange({ actualInclinePct: value })
          }
        />
      )}
    </div>
  );
}
