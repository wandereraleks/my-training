import {
  CheckCircle2,
  Check,
  Undo2,
  SkipForward,
} from 'lucide-react';

import {
  ActualSetStatus,
} from '../../../entities/workout/types';

interface Props {
  status: ActualSetStatus;
  disabled?: boolean;
  onComplete: () => void;
  onSkip: () => void;
  onReset: () => void;
}

export default function ActualSetActions({
  status,
  disabled = false,
  onComplete,
  onSkip,
  onReset,
}: Props) {
  if (status === ActualSetStatus.COMPLETED) {
    return (
      <button
        type="button"
        className="actual-set-action is-completed"
        disabled={disabled}
        onClick={onReset}
      >
        <CheckCircle2 size={20} />
        <span>Выполнено</span>
        <Undo2 size={16} />
      </button>
    );
  }

  if (status === ActualSetStatus.SKIPPED) {
    return (
      <button
        type="button"
        className="actual-set-action is-skipped"
        disabled={disabled}
        onClick={onReset}
      >
        <SkipForward size={18} />
        <span>Пропущен · Отменить</span>
      </button>
    );
  }

  return (
    <div className="actual-set-actions">
      <button
        type="button"
        className="actual-set-action"
        disabled={disabled}
        onClick={onComplete}
      >
        <Check size={18} />
        <span>Выполнено</span>
      </button>

      <button
        type="button"
        className="actual-set-skip"
        aria-label="Пропустить подход"
        title="Пропустить подход"
        disabled={disabled}
        onClick={onSkip}
      >
        <SkipForward size={20} />
      </button>
    </div>
  );
}
