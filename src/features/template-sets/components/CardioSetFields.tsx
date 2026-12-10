
import type { TemplateSetInput } from '../../../entities/workout-template/inputs';

import type { SetContext } from '../types';

import { getSetFieldVisibility } from '../set.config';

import DurationInput from './DurationInput';
import DistanceInput from './DistanceInput';
import SetNumberInput from './SetNumberInput';
import WeightInput from './WeightInput';
import RepetitionInput from './RepetitionInput';

type CardioSetFieldsProps = {
  set: TemplateSetInput;
  context: SetContext;
  disabled?: boolean;
  onChange: (
    patch: Partial<
      Omit<
        TemplateSetInput,
        | 'side'
        | 'pairNumber'
        | 'roundNumber'
        | 'setType'
        | 'intervalPhase'
      >
    >,
  ) => void;
};

export default function CardioSetFields({
  set,
  context,
  disabled = false,
  onChange,
}: CardioSetFieldsProps) {
  const fields = getSetFieldVisibility(context);

  return (
    <fieldset
      className="cardio-set-fields"
      disabled={disabled}
    >
      {fields.weight && (
        <WeightInput
          set={set}
          context={context}
          disabled={disabled}
          onChange={onChange}
        />
      )}

      {fields.repetitions && (
        <RepetitionInput
          set={set}
          disabled={disabled}
          onChange={onChange}
        />
      )}

      {fields.duration && (
        <DurationInput
          value={set.durationSec}
          disabled={disabled}
          onChange={value =>
            onChange({
              durationSec: value,
            })
          }
        />
      )}

      {fields.distance && (
        <DistanceInput
          value={set.distanceM}
          disabled={disabled}
          onChange={value =>
            onChange({
              distanceM: value,
            })
          }
        />
      )}

      {fields.speed && (
        <SetNumberInput
          label="Скорость, км/ч"
          value={set.speedKmh}
          min={0}
          disabled={disabled}
          placeholder="Не задана"
          onChange={value =>
            onChange({
              speedKmh: value,
            })
          }
        />
      )}

      {fields.incline && (
        <SetNumberInput
          label="Наклон, %"
          value={set.inclinePct}
          min={0}
          disabled={disabled}
          placeholder="Не задан"
          onChange={value =>
            onChange({
              inclinePct: value,
            })
          }
        />
      )}

      <SetNumberInput
        label="Индивидуальный отдых, сек."
        value={set.restOverrideSec}
        min={0}
        integer
        disabled={disabled}
        placeholder="Наследуется"
        hint="Пусто — наследование. 0 — без отдыха."
        onChange={value =>
          onChange({
            restOverrideSec: value,
          })
        }
      />
    </fieldset>
  );
}
