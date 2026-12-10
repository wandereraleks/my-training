import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';

interface Props {
  label: string;
  value: number | null;
  step?: number;
  min?: number;
  max?: number;
  integer?: boolean;
  disabled?: boolean;
  onChange: (value: number | null) => Promise<void>;
}

export default function ActualNumberInput({
  label,
  value,
  step = 1,
  min,
  max,
  integer = false,
  disabled = false,
  onChange,
}: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const safeStep =
    Number.isFinite(step) && step > 0
      ? step
      : 1;

  const displayValue =
    draft ?? (value === null ? '' : String(value));

  async function save(next: number | null) {
    if (disabled || isSaving) {
      return;
    }

    if (
      next !== null &&
      (
        !Number.isFinite(next) ||
        (min !== undefined && next < min) ||
        (max !== undefined && next > max) ||
        (integer && !Number.isInteger(next))
      )
    ) {
      setError('Укажите допустимое значение.');
      return;
    }

    setError('');

    if (next === value) {
      setDraft(null);
      return;
    }

    setIsSaving(true);

    try {
      await onChange(next);
      setDraft(null);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Не удалось сохранить значение.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  function commitDraft() {
    if (draft === null) {
      return;
    }

    const normalized = draft.trim().replace(',', '.');

    if (normalized === '') {
      void save(null);
      return;
    }

    if (!/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) {
      setError('Укажите корректное число.');
      return;
    }

    void save(Number(normalized));
  }

  function adjust(direction: number) {
    const raw = displayValue.trim().replace(',', '.');

    const parsed =
      raw === '' ? value ?? 0 : Number(raw);

    if (!Number.isFinite(parsed)) {
      setError('Укажите корректное число.');
      return;
    }

    let next = Number(
      (parsed + direction * safeStep).toFixed(8),
    );

    if (min !== undefined) {
      next = Math.max(min, next);
    }

    if (max !== undefined) {
      next = Math.min(max, next);
    }

    setDraft(String(next));
    void save(next);
  }

  return (
    <div className="actual-number-field">
      <label className="actual-number-label">
        <span>{label}</span>

        <div className="actual-number-control">
          <button
            type="button"
            aria-label={`Уменьшить: ${label}`}
            disabled={disabled || isSaving}
            onMouseDown={event => event.preventDefault()}
            onClick={() => adjust(-1)}
          >
            <Minus size={18} />
          </button>

          <input
            type="text"
            inputMode={integer ? 'numeric' : 'decimal'}
            value={displayValue}
            disabled={disabled || isSaving}
            aria-invalid={Boolean(error)}
            onChange={event => {
              setDraft(event.target.value);
              setError('');
            }}
            onBlur={commitDraft}
            onKeyDown={event => {
              if (event.key === 'Enter') {
                event.preventDefault();
                event.currentTarget.blur();
              }

              if (event.key === 'Escape') {
                setDraft(null);
                setError('');
              }
            }}
          />

          <button
            type="button"
            aria-label={`Увеличить: ${label}`}
            disabled={disabled || isSaving}
            onMouseDown={event => event.preventDefault()}
            onClick={() => adjust(1)}
          >
            <Plus size={18} />
          </button>
        </div>
      </label>

      {error && (
        <span
          className="actual-set-error"
          role="alert"
        >
          {error}
        </span>
      )}
    </div>
  );
}
