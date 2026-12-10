
import type { TemplateSetInput } from '../../../entities/workout-template/inputs';

import type { SetContext } from '../types';

import { getSetFieldVisibility } from '../set.config';

import WeightInput from './WeightInput';
import RepetitionInput from './RepetitionInput';
import SetNumberInput from './SetNumberInput';

type StrengthSetFieldsProps = {
  set: TemplateSetInput;
  context: SetContext;
  disabled?: boolean;
  onChange: (
    patch: Partial<
      Omit<
        TemplateSetInput,
        'side' | 'pairNumber' | 'roundNumber'
      >
    >,
  ) => void;
};

export default function StrengthSetFields({
  set,
  context,
  disabled = false,
  onChange,
}: StrengthSetFieldsProps) {
  const fields = getSetFieldVisibility(context);

  return (
    <fieldset
      className="strength-set-fields"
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
        <SetNumberInput
          label="Продолжительность, сек."
          value={set.durationSec}
          min={1}
          integer
          disabled={disabled}
          onChange={value =>
            onChange({
              durationSec: value,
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
