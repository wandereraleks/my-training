
import {
  IntervalPhase,
} from '../../../entities/workout-template/types';

type IntervalPhaseSelectorProps = {
  value: IntervalPhase | null;
  disabled?: boolean;
  onChange: (value: IntervalPhase) => void;
};

export default function IntervalPhaseSelector({
  value,
  disabled = false,
  onChange,
}: IntervalPhaseSelectorProps) {
  return (
    <div className="set-interval-phase">
      <span className="set-field-label">
        Фаза интервала
      </span>

      <div
        className="set-mode-switch"
        role="group"
        aria-label="Фаза интервала"
      >
        <button
          type="button"
          disabled={disabled}
          aria-pressed={
            value === IntervalPhase.WORK
          }
          className={
            value === IntervalPhase.WORK
              ? 'is-active'
              : ''
          }
          onClick={() =>
            onChange(IntervalPhase.WORK)
          }
        >
          Работа
        </button>

        <button
          type="button"
          disabled={disabled}
          aria-pressed={
            value === IntervalPhase.RECOVERY
          }
          className={
            value === IntervalPhase.RECOVERY
              ? 'is-active'
              : ''
          }
          onClick={() =>
            onChange(IntervalPhase.RECOVERY)
          }
        >
          Восстановление
        </button>
      </div>

      {value === null && (
        <span className="set-field-error">
          Выбери фазу интервала.
        </span>
      )}

      {value === IntervalPhase.RECOVERY && (
        <span className="set-field-hint">
          Продолжительность восстановления
          задаётся отдельно от отдыха
          после подхода.
        </span>
      )}
    </div>
  );
}
