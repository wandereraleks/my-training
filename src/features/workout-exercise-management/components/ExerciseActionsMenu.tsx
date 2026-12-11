import { useState } from 'react';

import {
  EllipsisVertical,
  ArrowUp,
  ArrowDown,
  Repeat,
  CircleMinus,
  Trash2,
} from 'lucide-react';

import type {
  WorkoutExerciseDetails,
} from '../../../entities/workout/read-models';

interface Props {
  item: WorkoutExerciseDetails;
  disabled?: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onReplace: () => void;
  onExclude: () => void;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

export default function ExerciseActionsMenu({
  item,
  disabled = false,
  canMoveUp,
  canMoveDown,
  onReplace,
  onExclude,
  onRemove,
  onMoveUp,
  onMoveDown,
}: Props) {
  const [isOpen, setIsOpen] = useState(false);

  const { exercise, actualSets } = item;

  const hasCompletedSets = actualSets.some(
    set => set.status === 'COMPLETED',
  );

  const isInactive =
    exercise.status === 'EXCLUDED' ||
    exercise.status === 'REPLACED';

  const canModify =
    !hasCompletedSets && !isInactive;

  const isManual = exercise.origin === 'MANUAL';

  const canReplace =
    canModify &&
    actualSets.some(set => set.status === 'PENDING');

  function run(action: () => void) {
    if (disabled) {
      return;
    }

    setIsOpen(false);
    action();
  }

  if (isInactive) {
    return null;
  }

  return (
    <div className="workout-exercise-actions">
      <button
        type="button"
        className="workout-management-icon"
        aria-label="Управление упражнением"
        aria-expanded={isOpen}
        disabled={disabled}
        onClick={() => setIsOpen(value => !value)}
      >
        <EllipsisVertical size={22} />
      </button>

      {isOpen && (
        <div className="workout-exercise-actions-list">
          {canReplace && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => run(onReplace)}
            >
              <Repeat size={18} />
              Заменить упражнение
            </button>
          )}

          <button
            type="button"
            disabled={disabled || !canMoveUp}
            onClick={() => run(onMoveUp)}
          >
            <ArrowUp size={18} />
            Переместить выше
          </button>

          <button
            type="button"
            disabled={disabled || !canMoveDown}
            onClick={() => run(onMoveDown)}
          >
            <ArrowDown size={18} />
            Переместить ниже
          </button>

          {canModify && !isManual && (
            <button
              type="button"
              className="is-danger"
              disabled={disabled}
              onClick={() => run(onExclude)}
            >
              <CircleMinus size={18} />
              Исключить упражнение
            </button>
          )}

          {canModify && isManual && (
            <button
              type="button"
              className="is-danger"
              disabled={disabled}
              onClick={() => run(onRemove)}
            >
              <Trash2 size={18} />
              Удалить упражнение
            </button>
          )}
        </div>
      )}
    </div>
  );
}
