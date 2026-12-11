import {
  beginStretchingOperation,
  endStretchingOperation,
} from '../../../features/workout-actual-sets/workout-finish-lock';

import { useRef, useState } from 'react';

import {
  Check,
  SkipForward,
  Undo2,
} from 'lucide-react';

import type {
  WorkoutBlock,
} from '../../../entities/workout/model';

import {
  WorkoutBlockStatus,
} from '../../../entities/workout/types';

import {
  WorkoutStatus,
} from '../../../entities/workout-types';

import {
  workoutRepository,
} from '../../../db/repositories/workout.repository';

import {
  useUser,
} from '../../../app/providers/useUser';

import './standalone-stretching.css';

interface Props {
  block: WorkoutBlock;
  workoutStatus: WorkoutStatus;
  disabled?: boolean;
}

export default function StandaloneStretchingBlock({
  block,
  workoutStatus,
  disabled = false,
}: Props) {
  const { currentUser } = useUser();

  const busyRef = useRef(false);

  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const status =
    block.status ?? WorkoutBlockStatus.PENDING;

  const isActive =
    workoutStatus === WorkoutStatus.IN_PROGRESS;

  const isPlanned =
    workoutStatus === WorkoutStatus.PLANNED;

  const isCompleted =
    status === WorkoutBlockStatus.COMPLETED;

  const isSkipped =
    status === WorkoutBlockStatus.SKIPPED;

  async function changeStatus(
    nextStatus: WorkoutBlockStatus,
  ) {
    if (
      !isActive ||
      disabled ||
      busyRef.current ||
      !beginStretchingOperation()
    ) {
      return;
    }

    busyRef.current = true;
    setIsBusy(true);
    setError(null);

    try {
      switch (nextStatus) {
        case WorkoutBlockStatus.COMPLETED:
          await workoutRepository.completeBlock(
            currentUser.id,
            block.id,
          );
          break;

        case WorkoutBlockStatus.SKIPPED:
          await workoutRepository.skipBlock(
            currentUser.id,
            block.id,
          );
          break;

        case WorkoutBlockStatus.PENDING:
          await workoutRepository.resetBlockStatus(
            currentUser.id,
            block.id,
          );
          break;
      }
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Не удалось сохранить статус растяжки.',
      );
    } finally {
      busyRef.current = false;
      endStretchingOperation();
      setIsBusy(false);
    }
  }

  if (isPlanned) {
    return null;
  }

  return (
    <div
      className={
        'standalone-stretching' +
        (isCompleted ? ' is-completed' : '') +
        (isSkipped ? ' is-skipped' : '')
      }
      aria-busy={isBusy}
    >
      <div
        className="stretching-status"
        aria-live="polite"
      >
        {isCompleted ? (
          <>
            <Check size={20} />
            <strong>Растяжка выполнена</strong>
          </>
        ) : isSkipped ? (
          <>
            <SkipForward size={20} />
            <strong>Растяжка пропущена</strong>
          </>
        ) : (
          <span>
            {isActive
              ? 'Выполни растяжку и отметь блок завершённым.'
              : 'Растяжка не выполнена'}
          </span>
        )}
      </div>

      {isActive && (
        <div className="stretching-actions">
          {isCompleted || isSkipped ? (
            <button
              type="button"
              className="stretching-button"
              disabled={isBusy || disabled}
              onClick={() =>
                void changeStatus(
                  WorkoutBlockStatus.PENDING,
                )
              }
            >
              <Undo2 size={18} />
              Отменить отметку
            </button>
          ) : (
            <>
              <button
                type="button"
                className="stretching-button stretching-primary"
                disabled={isBusy || disabled}
                onClick={() =>
                  void changeStatus(
                    WorkoutBlockStatus.COMPLETED,
                  )
                }
              >
                <Check size={20} />
                Выполнено
              </button>

              <button
                type="button"
                className="stretching-button"
                disabled={isBusy || disabled}
                onClick={() =>
                  void changeStatus(
                    WorkoutBlockStatus.SKIPPED,
                  )
                }
              >
                <SkipForward size={18} />
                Пропустить
              </button>
            </>
          )}
        </div>
      )}

      {isBusy && (
        <small role="status">
          Сохранение…
        </small>
      )}

      {error && (
        <p
          className="stretching-error"
          role="alert"
        >
          {error}
        </p>
      )}
    </div>
  );
}
