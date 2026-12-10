
import { useId } from 'react';

import type { SetType } from '../../../entities/workout-template/types';

import { SET_TYPE_OPTIONS } from '../set.config';

type SetTypeSelectorProps = {
  value: SetType;
  disabled?: boolean;
  onChange: (value: SetType) => void;
};

export default function SetTypeSelector({
  value,
  disabled = false,
  onChange,
}: SetTypeSelectorProps) {
  const id = useId();

  return (
    <div className="set-type-selector">
      <label htmlFor={id}>
        Тип подхода
      </label>

      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={event =>
          onChange(event.target.value as SetType)
        }
      >
        {SET_TYPE_OPTIONS.map(option => (
          <option
            key={option.value}
            value={option.value}
          >
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
