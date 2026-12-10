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
          {completedCount}/2
          {skippedCount > 0 &&
            ` · Пропущено: ${skippedCount}`}
        </span>
      </header>

      <div className="actual-set-pair-sides">
        {children}
      </div>
    </section>
  );
}
