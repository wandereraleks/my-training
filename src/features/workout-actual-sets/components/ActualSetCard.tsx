import { Trash2 } from 'lucide-react';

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

import PlannedSetSummary
  from '../../template-sets/components/PlannedSetSummary';

import ActualSetFields from './ActualSetFields';
import ActualSetActions from './ActualSetActions';

interface Props {
  set: ActualSet;
  plannedSet?: PlannedSet;
  context: SetContext;
  disabled?: boolean;
  onChange: (
    input: UpdateActualSetInput,
  ) => Promise<void>;
  onComplete: () => void;
  onSkip: () => void;
  onReset: () => void;
  onRemove: () => void;
}

export default function ActualSetCard({
  set,
  plannedSet,
  context,
  disabled = false,
  onChange,
  onComplete,
  onSkip,
  onReset,
  onRemove,
}: Props) {
  const isExtra = set.plannedSetId === null;

  const isCompleted =
    set.status === ActualSetStatus.COMPLETED;

  const isSkipped =
    set.status === ActualSetStatus.SKIPPED;

  const className = [
    'actual-set-card',
    isCompleted ? 'is-completed' : '',
    isSkipped ? 'is-skipped' : '',
    isExtra ? 'is-extra' : '',
  ].filter(Boolean).join(' ');

  return (
    <section className={className}>
      <header className="actual-set-header">
        <div className="actual-set-heading">
          <strong>Подход {set.setNumber}</strong>

          <span className="actual-set-meta">
            {set.setType === 'WARMUP'
              ? 'Разминочный'
              : 'Рабочий'}

            {set.roundNumber !== null &&
              ` · Раунд ${set.roundNumber}`}

            {set.side === 'LEFT' &&
              ' · Левая сторона'}

            {set.side === 'RIGHT' &&
              ' · Правая сторона'}

            {set.intervalPhase === 'WORK' &&
              ' · Работа'}

            {set.intervalPhase === 'RECOVERY' &&
              ' · Восстановление'}
          </span>
        </div>

        {isExtra && (
          <button
            type="button"
            className="actual-set-remove"
            aria-label="Удалить внеплановый подход"
            disabled={disabled}
            onClick={onRemove}
          >
            <Trash2 size={18} />
          </button>
        )}
      </header>

      {isExtra ? (
        <div className="actual-set-extra-label">
          Внеплановый подход
        </div>
      ) : plannedSet ? (
        <div className="actual-set-plan">
          <span className="actual-set-section-label">
            План
          </span>

          <PlannedSetSummary
            sets={[
              {
                ...plannedSet,
                restOverrideSec: null,
              },
            ]}
            context={context}
          />
        </div>
      ) : (
        <div className="actual-set-error">
          Плановый подход не найден.
        </div>
      )}

      <div className="actual-set-fact">
        <span className="actual-set-section-label">
          Фактический результат
        </span>

        <ActualSetFields
          set={set}
          context={context}
          disabled={disabled || isSkipped}
          onChange={onChange}
        />
      </div>

      <ActualSetActions
        status={set.status}
        disabled={disabled}
        onComplete={onComplete}
        onSkip={onSkip}
        onReset={onReset}
      />
    </section>
  );
}
