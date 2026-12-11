interface Props {
  exerciseName: string;
  action: 'EXCLUDE' | 'REMOVE';
  disabled?: boolean;
  error?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ExerciseActionDialog({
  exerciseName,
  action,
  disabled = false,
  error,
  onConfirm,
  onCancel,
}: Props) {
  const isRemove = action === 'REMOVE';

  return (
    <section
      className="workout-exercise-selection"
      aria-label="Подтверждение действия"
    >
      <h3>
        {isRemove
          ? 'Удалить упражнение?'
          : 'Исключить упражнение?'}
      </h3>

      <strong>{exerciseName}</strong>

      <p className="workout-muted">
        {isRemove
          ? 'Внеплановое упражнение и его подходы будут удалены.'
          : 'Упражнение останется в исходном плане, но больше не будет участвовать в выполнении тренировки.'}
      </p>

      {error && (
        <p className="actual-set-error" role="alert">
          {error}
        </p>
      )}

      <button
        type="button"
        className="workout-management-danger"
        disabled={disabled}
        onClick={onConfirm}
      >
        {disabled
          ? 'Сохранение…'
          : isRemove
            ? 'Удалить'
            : 'Исключить'}
      </button>

      <button
        type="button"
        className="workout-management-secondary"
        disabled={disabled}
        onClick={onCancel}
      >
        Отмена
      </button>
    </section>
  );
}
