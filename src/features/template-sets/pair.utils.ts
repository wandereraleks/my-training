
import type { TemplateSetInput } from '../../entities/workout-template/inputs';

import {
  ExerciseSide,
  SetType,
  IntervalPhase,
} from '../../entities/workout-template/types';

import type { SetDraft } from './types';

export type PairSide =
  | typeof ExerciseSide.LEFT
  | typeof ExerciseSide.RIGHT;

export type PairSidePatch = Partial<
  Omit<
    TemplateSetInput,
    | 'side'
    | 'pairNumber'
    | 'roundNumber'
    | 'setType'
    | 'intervalPhase'
  >
>;

export function getPairSides(
  draft: SetDraft,
): {
  left: TemplateSetInput;
  right: TemplateSetInput;
} {
  const left = draft.sets.find(
    set => set.side === ExerciseSide.LEFT,
  );

  const right = draft.sets.find(
    set => set.side === ExerciseSide.RIGHT,
  );

  if (
    draft.sets.length !== 2 ||
    !left ||
    !right
  ) {
    throw new Error(
      'Некорректная структура одностороннего подхода',
    );
  }

  return { left, right };
}

export function updatePairSide(
  draft: SetDraft,
  side: PairSide,
  patch: PairSidePatch,
): SetDraft {
  getPairSides(draft);

  return {
    ...draft,
    sets: draft.sets.map(set =>
      set.side === side
        ? { ...set, ...patch }
        : set,
    ),
  };
}

export function updatePairSetType(
  draft: SetDraft,
  setType: SetType,
): SetDraft {
  getPairSides(draft);

  return {
    ...draft,
    sets: draft.sets.map(set => ({
      ...set,
      setType,
    })),
  };
}

export function updatePairIntervalPhase(
  draft: SetDraft,
  intervalPhase: IntervalPhase | null,
): SetDraft {
  getPairSides(draft);

  return {
    ...draft,
    sets: draft.sets.map(set => ({
      ...set,
      intervalPhase,
    })),
  };
}

export function copyPairSide(
  draft: SetDraft,
  sourceSide: PairSide,
): SetDraft {
  const { left, right } = getPairSides(draft);

  const source =
    sourceSide === ExerciseSide.LEFT
      ? left
      : right;

  const targetSide =
    sourceSide === ExerciseSide.LEFT
      ? ExerciseSide.RIGHT
      : ExerciseSide.LEFT;

  return updatePairSide(
    draft,
    targetSide,
    {
      plannedWeightKg: source.plannedWeightKg,
      weightUnitCount: source.weightUnitCount,
      repsMin: source.repsMin,
      repsMax: source.repsMax,
      durationSec: source.durationSec,
      distanceM: source.distanceM,
      speedKmh: source.speedKmh,
      inclinePct: source.inclinePct,
      restOverrideSec: source.restOverrideSec,
    },
  );
}

export function arePairSideValuesEqual(
  draft: SetDraft,
): boolean {
  const { left, right } = getPairSides(draft);

  return (
    left.plannedWeightKg === right.plannedWeightKg &&
    left.weightUnitCount === right.weightUnitCount &&
    left.repsMin === right.repsMin &&
    left.repsMax === right.repsMax &&
    left.durationSec === right.durationSec &&
    left.distanceM === right.distanceM &&
    left.speedKmh === right.speedKmh &&
    left.inclinePct === right.inclinePct &&
    left.restOverrideSec === right.restOverrideSec
  );
}
