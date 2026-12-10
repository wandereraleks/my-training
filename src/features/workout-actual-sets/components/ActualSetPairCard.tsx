import type { ReactNode } from 'react';

import type {
  ActualSet,
} from '../../../entities/workout/model';

import {
  ActualSetStatus,
} from '../../../entities/workout/types';

interface Props {
  pairNumber: number;
  roundNumber: number | null;
  left: ActualSet;
  right: ActualSet;
  children: ReactNode;
}

export default function ActualSetPairCard({
  pairNumber,
  roundNumber,
  left,
  right,
  children,
}: Props) {
  const completedCount = [left, right].filter(
    set => set.status === ActualSetStatus.COMPLETED,
  ).length;

  const skippedCount = [left, right].filter(
    set => set.status === ActualSetStatus.SKIPPED,
  ).length;

  const isCompleted = completedCount === 2;

  return (
    <section
      className={[
        'actual-set-pair',
        isCompleted ? 'is-completed' : '',
      ].filter(Boolean).join(' ')}
    >
      <header className="actual-set-pair-header">
        <strong>
          Подход {pairNumber}
          {roundNumber !== null &&
            ` · Раунд ${roundNumber}`}
        </strong>

        <span className="actual-set-meta">
          {completedCount}/2 стороны
        </span>
      </header>

      <progress
        className="actual-set-pair-progress"
        value={completedCount}
        max={2}
        aria-label="Выполнение сторон"
      />

      {skippedCount > 0 && (
        <span className="actual-set-meta">
          Пропущено сторон: {skippedCount}
        </span>
      )}

      <div className="actual-set-pair-sides">
        {children}
      </div>
    </section>
  );
}
