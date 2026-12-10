
import type { TemplateSetInput } from '../../../entities/workout-template/inputs';

import type { SetContext } from '../types';

import { getSetFieldVisibility } from '../set.config';

import DurationInput from './DurationInput';
import RepetitionInput from './RepetitionInput';
import SetNumberInput from './SetNumberInput';
import WeightInput from './WeightInput';

type StretchingSetFieldsProps = {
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

export default function StretchingSetFields({
  set,
  context,
  disabled = false,
  onChange,
}: StretchingSetFieldsProps) {
  const fields = getSetFieldVisibility(context);

  return (
    <fieldset
      className="stretching-set-fields"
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

      {fields.repetitions && (
        <RepetitionInput
          set={set}
          disabled={disabled}
          onChange={onChange}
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
