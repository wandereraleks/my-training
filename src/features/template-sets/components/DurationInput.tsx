
import SetNumberInput from './SetNumberInput';

type DurationInputProps = {
  value: number | null;
  disabled?: boolean;
  onChange: (value: number | null) => void;
};

export default function DurationInput({
  value,
  disabled = false,
  onChange,
}: DurationInputProps) {
  const minutes =
    value === null
      ? null
      : Math.floor(value / 60);

  const seconds =
    value === null
      ? null
      : value % 60;

  function updateDuration(
    nextMinutes: number | null,
    nextSeconds: number | null,
  ) {
    const total =
      (nextMinutes ?? 0) * 60 +
      (nextSeconds ?? 0);

    if (!Number.isSafeInteger(total)) {
      return;
    }

    onChange(total > 0 ? total : null);
  }

  return (
    <div className="set-duration-input">
      <span className="set-field-label">
        Продолжительность
      </span>

      <div className="set-fields-grid">
        <SetNumberInput
          label="Минуты"
          value={minutes}
          min={0}
          integer
          disabled={disabled}
          onChange={next =>
            updateDuration(next, seconds)
          }
        />

        <SetNumberInput
          label="Секунды"
          value={seconds}
          min={0}
          max={59}
          integer
          disabled={disabled}
          onChange={next =>
            updateDuration(minutes, next)
          }
        />
      </div>

      <span className="set-field-hint">
        {value === null
          ? 'Продолжительность не задана'
          : `Всего: ${value} сек.`}
      </span>
    </div>
  );
}
