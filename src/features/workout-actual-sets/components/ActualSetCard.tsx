import { useEffect, useRef, useState } from 'react';

import {
  workoutSaveRegistry,
} from '../workout-save-registry';
import {
  Trash2,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Circle,
  SkipForward,
} from 'lucide-react';

import {
  ActualSetSaveContext,
} from '../actual-set-save-context';

import {
  useActualSetSaveCoordinator,
} from '../useActualSetSaveCoordinator';

import type {
  ActualSet,
  PlannedSet,
} from '../../../entities/workout/model';

import type {
  UpdateActualSetInput,
} from '../../../entities/workout/inputs';

import type {
  SetContext,
} from '../../template-sets/types';

import {
  ActualSetStatus,
} from '../../../entities/workout/types';

import {
  formatPlannedSet,
  formatActualSet,
} from '../compact-set-summary';

import ActualSetFields from './ActualSetFields';
import ActualSetActions from './ActualSetActions';

interface Props {
  set: ActualSet;
  plannedSet?: PlannedSet;
  context: SetContext;
  disabled?: boolean;
  isExpanded: boolean;
  onToggle: () => void;
  onChange: (
    input: UpdateActualSetInput,
  ) => Promise<void>;
  onComplete: () => Promise<void>;
  onSkip: () => Promise<void>;
  onReset: () => Promise<void>;
  onRemove: () => Promise<void> | void;
}

export default function ActualSetCard({
  set,
  plannedSet,
  context,
  disabled = false,
  isExpanded,
  onToggle,
  onChange,
  onComplete,
  onSkip,
  onReset,
  onRemove,
}: Props) {
  const coordinator = useActualSetSaveCoordinator();

  const statusOperationRef =
    useRef<Promise<void> | null>(null);

  useEffect(() => {
    return workoutSaveRegistry.register(
      set.workoutExerciseId,
      set.id,
      async () => {
        const pending = statusOperationRef.current;

        if (pending) {
          await pending;
        }

        await coordinator.flushAll();
      },
    );
  }, [
    set.workoutExerciseId,
    set.id,
    coordinator,
  ]);

  const actionRef = useRef(false);

  const observedStatusRef = useRef(set.status);

  const [expectedStatus, setExpectedStatus] =
    useState<ActualSetStatus | null>(null);

  const isAwaitingConfirmation =
    expectedStatus !== null &&
    expectedStatus !== set.status;

  useEffect(() => {
    observedStatusRef.current = set.status;

    if (expectedStatus === set.status) {
      actionRef.current = false;
    }
  }, [set.status, expectedStatus]);

  const [confirmationTimeout, setConfirmationTimeout] =
    useState(false);

  useEffect(() => {
    if (!isAwaitingConfirmation) {
      return;
    }

    const timer = window.setTimeout(() => {
      setConfirmationTimeout(true);
    }, 10000);

    return () => window.clearTimeout(timer);
  }, [isAwaitingConfirmation, expectedStatus]);

  async function recoverConfirmation() {
    try {
      await workoutSaveRegistry.flushAll();
      window.location.reload();
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : 'Не удалось сохранить изменения.',
      );
    }
  }

  const [isActing, setIsActing] = useState(false);
  const [actionError, setActionError] = useState('');

  function runStatusAction(
    action: () => Promise<void> | void,
    flush = true,
    targetStatus?: ActualSetStatus,
  ) {
    if (disabled || actionRef.current) {
      return;
    }

    const operation = executeStatusAction(
      action,
      flush,
      targetStatus,
    );

    statusOperationRef.current = operation;

    void operation.finally(() => {
      if (statusOperationRef.current === operation) {
        statusOperationRef.current = null;
      }
    }).catch(() => {
      // Ошибка отображается в карточке подхода.
    });
  }

  async function executeStatusAction(
    action: () => Promise<void> | void,
    flush: boolean,
    targetStatus?: ActualSetStatus,
  ) {
    if (disabled || actionRef.current) {
      return;
    }

    actionRef.current = true;
    setExpectedStatus(null);
    setConfirmationTimeout(false);
    setIsActing(true);
    setActionError('');

    try {
      if (flush) {
        await coordinator.flushAll();
      }

      await action();

      if (
        targetStatus !== undefined &&
        observedStatusRef.current !== targetStatus
      ) {
        setExpectedStatus(targetStatus);
      } else {
        actionRef.current = false;
      }
    } catch (error) {
      actionRef.current = false;
      setExpectedStatus(null);
      setActionError(
        error instanceof Error
          ? error.message
          : 'Не удалось выполнить операцию.',
      );

      throw error;
    } finally {
      setIsActing(false);
    }
  }

  const isExtra = set.plannedSetId === null;

  const isCompleted =
    set.status === ActualSetStatus.COMPLETED;

  const isSkipped =
    set.status === ActualSetStatus.SKIPPED;

  const className = [
    'actual-set-card',
    isExpanded ? 'is-expanded' : 'is-collapsed',
    isCompleted ? 'is-completed' : '',
    isSkipped ? 'is-skipped' : '',
    isExtra ? 'is-extra' : '',
  ].filter(Boolean).join(' ');

  return (
    <section className={className}>
      <header className="actual-set-header">
        <button
          type="button"
          className="actual-set-toggle"
          aria-expanded={isExpanded}
          disabled={isActing || isAwaitingConfirmation}
          onClick={onToggle}
        >
          {isCompleted ? (
            <CheckCircle2 size={20} />
          ) : isSkipped ? (
            <SkipForward size={18} />
          ) : (
            <Circle size={18} />
          )}

          <span className="actual-set-heading">
            <strong>
              {set.side === 'LEFT'
                ? 'Левая сторона'
                : set.side === 'RIGHT'
                  ? 'Правая сторона'
                  : `Подход ${set.setNumber}`}
            </strong>

          <span className="actual-set-meta">
            {set.setType === 'WARMUP'
              ? 'Разминочный'
              : 'Рабочий'}

            {set.roundNumber !== null &&
              ` · Раунд ${set.roundNumber}`}

            {set.intervalPhase === 'WORK' &&
              ' · Работа'}

            {set.intervalPhase === 'RECOVERY' &&
              ' · Восстановление'}
          </span>

          {!isExpanded && (
            <span className="actual-set-compact-summary">
              {isCompleted
                ? formatActualSet(set, context)
                : isSkipped
                  ? 'Пропущен'
                  : plannedSet
                    ? `План: ${formatPlannedSet(plannedSet, context)}`
                    : 'Внеплановый подход'}
            </span>
          )}
          </span>

          {isExpanded
            ? <ChevronUp size={18} />
            : <ChevronDown size={18} />}
        </button>

        {isExtra && isExpanded && (
          <button
            type="button"
            className="actual-set-remove"
            aria-label="Удалить внеплановый подход"
            disabled={disabled || isActing || isAwaitingConfirmation}
            onClick={() => {
              void runStatusAction(onRemove);
            }}
          >
            <Trash2 size={18} />
          </button>
        )}
      </header>

      <div
        className="actual-set-body"
        hidden={!isExpanded}
      >
        {isExtra ? (
          <span className="actual-set-extra-label">
            Внеплановый подход
          </span>
        ) : plannedSet ? (
          <div className="actual-set-plan">
            План: {formatPlannedSet(plannedSet, context)}
          </div>
        ) : (
          <div className="actual-set-error">
            Плановый подход не найден.
          </div>
        )}

        <div className="actual-set-fact">
        <ActualSetSaveContext.Provider value={coordinator}>
          <ActualSetFields
            set={set}
            context={context}
            disabled={
              disabled ||
              isSkipped ||
              isActing ||
              isAwaitingConfirmation
            }
            onChange={onChange}
          />
        </ActualSetSaveContext.Provider>
      </div>

      <ActualSetActions
        status={set.status}
        disabled={disabled || isActing || isAwaitingConfirmation}
        onComplete={() => {
          void runStatusAction(
            onComplete,
            true,
            ActualSetStatus.COMPLETED,
          );
        }}
        onSkip={() => {
          void runStatusAction(
            onSkip,
            true,
            ActualSetStatus.SKIPPED,
          );
        }}
        onReset={() => {
          void runStatusAction(
            onReset,
            !isSkipped,
            ActualSetStatus.PENDING,
          );
        }}
      />

      </div>

      {(isActing || isAwaitingConfirmation) && (
        <span
          className="actual-set-saving"
          role="status"
        >
          Сохранение подхода…
        </span>
      )}

      {isAwaitingConfirmation &&
        confirmationTimeout && (
          <div
            className="actual-set-error"
            role="alert"
          >
            <p>
              Подтверждение изменения статуса задерживается.
            </p>

            <button
              type="button"
              onClick={() => {
                void recoverConfirmation();
              }}
            >
              Перечитать данные
            </button>
          </div>
        )}

      {actionError && (
        <div
          className="actual-set-error"
          role="alert"
        >
          {actionError}
        </div>
      )}
    </section>
  );
}
