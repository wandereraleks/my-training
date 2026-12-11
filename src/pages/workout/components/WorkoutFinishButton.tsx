import {
  CheckCircle,
  LoaderCircle,
} from 'lucide-react';

import type {
  WorkoutFinishAssessment,
} from '../../../entities/workout/finish-policy';

import {
  WorkoutFinishDialog,
} from './WorkoutFinishDialog';

interface Props {
  isBusy: boolean;
  disabled: boolean;
  assessment: WorkoutFinishAssessment | null;
  error: string;
  onFinish: () => void;
  onConfirm: () => void;
  onCancel: () => void;
}

export function WorkoutFinishButton({
  isBusy,
  disabled,
  assessment,
  error,
  onFinish,
  onConfirm,
  onCancel,
}: Props) {
  return (
    <section
      className="workout-finish"
      aria-label="Завершение тренировки"
      aria-busy={isBusy}
    >
      {error && (
        <div
          className="workout-operation-error"
          role="alert"
        >
          {error}
        </div>
      )}

      {assessment ? (
        <WorkoutFinishDialog
          assessment={assessment}
          disabled={isBusy || disabled}
          onConfirm={onConfirm}
          onCancel={onCancel}
        />
      ) : (
        <button
          type="button"
          className="workout-primary-button"
          disabled={disabled || isBusy}
          onClick={onFinish}
        >
          {isBusy
            ? <LoaderCircle
                size={20}
                className="workout-finish-spinner"
              />
            : <CheckCircle size={20} />}

          {isBusy
            ? 'Сохранение тренировки…'
            : 'Завершить тренировку'}
        </button>
      )}
    </section>
  );
}
