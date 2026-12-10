
import { useState } from 'react';

import type { TemplateSetInput } from '../../../entities/workout-template/inputs';

import type { RepetitionMode } from '../types';

import { getRepetitionMode } from '../set.utils';

import SetNumberInput from './SetNumberInput';

type RepetitionInputProps = {
  set: TemplateSetInput;
  disabled?: boolean;
  onChange: (
    patch: Pick<
      TemplateSetInput,
      'repsMin' | 'repsMax'
    >,
  ) => void;
};

export default function RepetitionInput({
  set,
  disabled = false,
  onChange,
}: RepetitionInputProps) {
  const [mode, setMode] =
    useState<RepetitionMode>(
      () => getRepetitionMode(set),
    );

  const invalidRange =
    set.repsMin !== null &&
    set.repsMax !== null &&
    set.repsMin > set.repsMax;

  const incompleteRange =
    (set.repsMin === null) !==
    (set.repsMax === null);

  function changeMode(next: RepetitionMode) {
    if (next === mode) {
      return;
    }

    setMode(next);

    if (next === 'FIXED') {
      const value =
        set.repsMin ?? set.repsMax;

      onChange({
        repsMin: value,
        repsMax: value,
      });
    } else {
      onChange({
        repsMin: set.repsMin,
        repsMax: set.repsMax,
      });
    }
  }

  return (
    <div className="set-repetition-input">
      <span className="set-field-label">
        Повторения
      </span>

      <div
        className="set-mode-switch"
        role="group"
        aria-label="Способ задания повторений"
      >
        <button
          type="button"
          disabled={disabled}
          aria-pressed={mode === 'FIXED'}
          className={
            mode === 'FIXED' ? 'is-active' : ''
          }
          onClick={() => changeMode('FIXED')}
        >
          Фиксированные
        </button>

        <button
          type="button"
          disabled={disabled}
          aria-pressed={mode === 'RANGE'}
          className={
            mode === 'RANGE' ? 'is-active' : ''
          }
          onClick={() => changeMode('RANGE')}
        >
          Диапазон
        </button>
      </div>

      {mode === 'FIXED' ? (
        <SetNumberInput
          label="Количество"
          value={set.repsMin}
          min={1}
          integer
          disabled={disabled}
          onChange={value =>
            onChange({
              repsMin: value,
              repsMax: value,
            })
          }
        />
      ) : (
        <div className="set-fields-grid">
          <SetNumberInput
            label="От"
            value={set.repsMin}
            min={1}
            integer
            disabled={disabled}
            onChange={value =>
              onChange({
                repsMin: value,
                repsMax: set.repsMax,
              })
            }
          />

          <SetNumberInput
            label="До"
            value={set.repsMax}
            min={1}
            integer
            disabled={disabled}
            onChange={value =>
              onChange({
                repsMin: set.repsMin,
                repsMax: value,
              })
            }
          />
        </div>
      )}

      {invalidRange && (
        <span
          className="set-field-error"
          role="alert"
        >
          Максимум не может быть меньше минимума.
        </span>
      )}

      {incompleteRange && (
        <span
          className="set-field-error"
          role="alert"
        >
          Заполни обе границы диапазона.
        </span>
      )}
    </div>
  );
}
