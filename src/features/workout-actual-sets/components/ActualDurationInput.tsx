import ActualNumberInput from './ActualNumberInput';

interface Props {
  value: number | null;
  disabled?: boolean;
  onChange: (
    value: number | null,
  ) => Promise<void>;
}

export default function ActualDurationInput({
  value,
  disabled = false,
  onChange,
}: Props) {
  const minutes = value === null
    ? null
    : Math.floor(value / 60);

  const seconds = value === null
    ? null
    : value % 60;

  return (
    <div className="actual-duration-field">
      <span className="actual-set-section-label">
        Длительность
      </span>

      <div className="actual-duration-fields">
        <ActualNumberInput
          label="Минуты"
          value={minutes}
          min={0}
          integer
          disabled={disabled}
          onChange={async next => {
            if (next === null && !seconds) {
              await onChange(null);
              return;
            }

            await onChange(
              (next ?? 0) * 60 +
              (seconds ?? 0),
            );
          }}
        />

        <ActualNumberInput
          label="Секунды"
          value={seconds}
          min={0}
          max={59}
          integer
          disabled={disabled}
          onChange={async next => {
            if (next === null && !minutes) {
              await onChange(null);
              return;
            }

            await onChange(
              (minutes ?? 0) * 60 +
              (next ?? 0),
            );
          }}
        />
      </div>
    </div>
  );
}
