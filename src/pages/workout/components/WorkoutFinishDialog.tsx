import type {
  WorkoutFinishAssessment,
} from '../../../entities/workout/finish-policy';

import {
  WorkoutStatus,
} from '../../../entities/workout-types';

interface Props {
  assessment: WorkoutFinishAssessment;
  disabled: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function WorkoutFinishDialog({
  assessment,
  disabled,
  onConfirm,
  onCancel,
}: Props) {
  const isPartial =
    assessment.finalStatus === WorkoutStatus.PARTIAL;

  return (
    <section
      className="workout-finish-dialog"
      role="group"
      aria-labelledby="workout-finish-title"
    >
      <h2 id="workout-finish-title">
        {isPartial
          ? 'Завершить тренировку частично?'
          : 'Завершить тренировку?'}
      </h2>

      <p>
        Выполнено {assessment.completedPlannedItemCount}
        {' из '}
        {assessment.plannedItemCount}
        {' плановых элементов.'}
      </p>

      {assessment.unfinishedPlannedItemCount > 0 && (
        <p>
          Не выполнено по плану:
          {' '}
          {assessment.unfinishedPlannedItemCount}.
        </p>
      )}

      {assessment.pendingExtraSetCount > 0 && (
        <p>
          Незавершённых внеплановых подходов:
          {' '}
          {assessment.pendingExtraSetCount}.
        </p>
      )}

      <p className="workout-muted">
        Все сохранённые результаты останутся
        в истории тренировки.
      </p>

      <button
        type="button"
        className="workout-primary-button"
        disabled={disabled}
        onClick={onConfirm}
      >
        {isPartial
          ? 'Завершить частично'
          : 'Завершить тренировку'}
      </button>

      <button
        type="button"
        className="workout-finish-secondary"
        disabled={disabled}
        onClick={onCancel}
      >
        Продолжить тренировку
      </button>
    </section>
  );
}
