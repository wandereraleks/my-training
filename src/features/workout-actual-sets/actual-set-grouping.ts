import type {
  ActualSet,
} from '../../entities/workout/model';

import {
  ExerciseSide,
} from '../../entities/workout-template/types';

export type ActualSetGroup =
  | {
      kind: 'SINGLE';
      id: string;
      set: ActualSet;
    }
  | {
      kind: 'PAIR';
      id: string;
      pairNumber: number;
      roundNumber: number | null;
      left: ActualSet;
      right: ActualSet;
    };

export function groupActualSets(
  actualSets: ActualSet[],
  isUnilateral: boolean,
): ActualSetGroup[] {
  const ordered = [...actualSets].sort(
    (a, b) =>
      (a.roundNumber ?? 0) -
        (b.roundNumber ?? 0) ||
      a.setNumber - b.setNumber,
  );

  const groups: ActualSetGroup[] = [];
  const processed = new Set<string>();

  for (const set of ordered) {
    if (processed.has(set.id)) {
      continue;
    }

    if (
      !isUnilateral ||
      set.plannedSetId === null ||
      set.pairNumber === null ||
      set.side === ExerciseSide.BOTH
    ) {
      groups.push({
        kind: 'SINGLE',
        id: set.id,
        set,
      });

      processed.add(set.id);
      continue;
    }

    const candidates = ordered.filter(
      candidate =>
        candidate.plannedSetId !== null &&
        candidate.pairNumber === set.pairNumber &&
        candidate.roundNumber === set.roundNumber &&
        candidate.workoutExerciseId ===
          set.workoutExerciseId,
    );

    const left = candidates.find(
      candidate =>
        candidate.side === ExerciseSide.LEFT,
    );

    const right = candidates.find(
      candidate =>
        candidate.side === ExerciseSide.RIGHT,
    );

    if (
      candidates.length === 2 &&
      left &&
      right &&
      !processed.has(left.id) &&
      !processed.has(right.id) &&
      left.setType === right.setType &&
      left.intervalPhase === right.intervalPhase
    ) {
      groups.push({
        kind: 'PAIR',
        id: `pair:${left.id}:${right.id}`,
        pairNumber: set.pairNumber,
        roundNumber: set.roundNumber,
        left,
        right,
      });

      processed.add(left.id);
      processed.add(right.id);
    } else {
      groups.push({
        kind: 'SINGLE',
        id: set.id,
        set,
      });

      processed.add(set.id);
    }
  }

  return groups;
}
