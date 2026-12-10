
import { useId, useState } from 'react';

type SetNumberInputProps = {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  min?: number;
  max?: number;
  integer?: boolean;
  disabled?: boolean;
  placeholder?: string;
  hint?: string;
};

export default function SetNumberInput({
  label,
  value,
  onChange,
  min = 0,
  max,
  integer = false,
  disabled = false,
  placeholder,
  hint,
}: SetNumberInputProps) {
  const id = useId();

  const [draft, setDraft] = useState<string | null>(
    null,
  );

  const text = draft ?? (
    value === null ? '' : String(value)
  );

  const normalized = text.trim().replace(',', '.');

  const parsed = Number(normalized);

  const isValid =
    normalized === '' ||
    (
      /^\d+(?:\.\d+)?$/.test(normalized) &&
      Number.isFinite(parsed) &&
      parsed >= min &&
      (max === undefined || parsed <= max) &&
      (!integer || Number.isSafeInteger(parsed))
    );

  function handleChange(next: string) {
    setDraft(next);

    const normalizedNext = next
      .trim()
      .replace(',', '.');

    if (normalizedNext === '') {
      onChange(null);
      return;
    }

    if (!/^\d+(?:\.\d+)?$/.test(normalizedNext)) {
      return;
    }

    const number = Number(normalizedNext);

    if (
      !Number.isFinite(number) ||
      number < min ||
      (max !== undefined && number > max) ||
      (integer && !Number.isSafeInteger(number))
    ) {
      return;
    }

    onChange(number);
  }

  return (
    <div className="set-number-field">
      <label htmlFor={id}>
        {label}
      </label>

      <input
        id={id}
        type="text"
        inputMode={integer ? 'numeric' : 'decimal'}
        value={text}
        disabled={disabled}
        placeholder={placeholder}
        aria-invalid={!isValid}
        aria-describedby={
          !isValid || hint
            ? `${id}-hint`
            : undefined
        }
        onChange={event =>
          handleChange(event.target.value)
        }
        onBlur={() => setDraft(null)}
      />

      {(!isValid || hint) && (
        <span
          id={`${id}-hint`}
          className={
            isValid
              ? 'set-field-hint'
              : 'set-field-error'
          }
        >
          {isValid
            ? hint
            : 'Некорректное значение'}
        </span>
      )}
    </div>
  );
}
