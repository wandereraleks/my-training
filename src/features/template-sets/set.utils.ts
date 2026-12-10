
import { LoadType, WeightMode } from '../../entities/exercise/types';

import type { TemplateSetInput } from '../../entities/workout-template/inputs';

import {
  BlockType,
  ExerciseSide,
  IntervalPhase,
  SetType,
} from '../../entities/workout-template/types';

import {
  DEFAULT_DURATION_SEC,
  DEFAULT_REPETITIONS,
  DEFAULT_WEIGHT_UNIT_COUNT,
  getSetFieldVisibility,
  isRoundBasedBlock,
  supportsWeight,
} from './set.config';

import type {
  RepetitionMode,
  SetContext,
  SetDraft,
  WeightSummary,
} from './types';

export function createEmptySet(): TemplateSetInput {
  return {
    roundNumber: null,
    pairNumber: null,
    setType: SetType.WORKING,
    side: ExerciseSide.BOTH,
    intervalPhase: null,
    plannedWeightKg: null,
    weightUnitCount: null,
    repsMin: null,
    repsMax: null,
    durationSec: null,
    distanceM: null,
    speedKmh: null,
    inclinePct: null,
    restOverrideSec: null,
  };
}

export function createDefaultSet(
  context: SetContext,
  roundNumber: number | null = null,
  side: ExerciseSide = ExerciseSide.BOTH,
): TemplateSetInput {
  const fields = getSetFieldVisibility(context);

  const set = createEmptySet();

  set.side = side;

  if (isRoundBasedBlock(context.blockType)) {
    const round = roundNumber ?? 1;

    if (
      !Number.isSafeInteger(round) ||
      round < 1 ||
      round > context.rounds
    ) {
      throw new Error('Некорректный номер раунда');
    }

    set.roundNumber = round;
  }

  if (fields.intervalPhase) {
    set.intervalPhase = IntervalPhase.WORK;
  }

  if (fields.weightUnitCount) {
    set.weightUnitCount =
      DEFAULT_WEIGHT_UNIT_COUNT;
  }

  if (fields.repetitions) {
    set.repsMin = DEFAULT_REPETITIONS;
    set.repsMax = DEFAULT_REPETITIONS;
  }

  if (
    fields.duration &&
    (!fields.repetitions || fields.intervalPhase)
  ) {
    set.durationSec = DEFAULT_DURATION_SEC;
  }

  if (context.blockType === BlockType.WARMUP) {
    set.setType = SetType.WARMUP;
  }

  return set;
}

export function createSetDraft(
  sets: TemplateSetInput[],
): SetDraft {
  return {
    draftId: crypto.randomUUID(),
    sets: structuredClone(sets),
  };
}

export function createSetDrafts(
  sets: TemplateSetInput[],
): SetDraft[] {
  const drafts: SetDraft[] = [];

  const pairs = new Map<string, SetDraft>();

  for (const set of sets) {
    if (set.pairNumber === null) {
      drafts.push(createSetDraft([set]));
      continue;
    }

    const key =
      `${set.roundNumber ?? 'none'}:${set.pairNumber}`;

    const existing = pairs.get(key);

    if (existing) {
      existing.sets.push(structuredClone(set));
    } else {
      const draft = createSetDraft([set]);

      pairs.set(key, draft);
      drafts.push(draft);
    }
  }

  return drafts;
}

export function createDefaultSetDraft(
  context: SetContext,
  roundNumber: number | null = null,
): SetDraft {
  if (!context.exercise.isUnilateral) {
    return createSetDraft([
      createDefaultSet(context, roundNumber),
    ]);
  }

  const left = createDefaultSet(
    context,
    roundNumber,
    ExerciseSide.LEFT,
  );

  const right = createDefaultSet(
    context,
    roundNumber,
    ExerciseSide.RIGHT,
  );

  return createSetDraft([
    { ...left, pairNumber: 1 },
    { ...right, pairNumber: 1 },
  ]);
}

export function addSetDraft(
  drafts: SetDraft[],
  context: SetContext,
  roundNumber: number | null = null,
): SetDraft[] {
  const round = isRoundBasedBlock(context.blockType)
    ? roundNumber ?? 1
    : null;

  if (
    round !== null &&
    (
      !Number.isSafeInteger(round) ||
      round < 1 ||
      round > context.rounds
    )
  ) {
    throw new Error('Некорректный номер раунда');
  }

  const previous = [...drafts]
    .reverse()
    .find(
      draft =>
        draft.sets[0]?.roundNumber === round,
    );

  const next = previous
    ? createSetDraft(previous.sets)
    : createDefaultSetDraft(context, round);

  return [...drafts, next];
}

export function duplicateSetDraft(
  drafts: SetDraft[],
  draftId: string,
): SetDraft[] {
  const index = drafts.findIndex(
    draft => draft.draftId === draftId,
  );

  if (index < 0) {
    throw new Error('Подход не найден');
  }

  const next = [...drafts];

  next.splice(
    index + 1,
    0,
    createSetDraft(drafts[index].sets),
  );

  return next;
}

export function updateSetDraft(
  drafts: SetDraft[],
  draftId: string,
  setIndex: number,
  patch: Partial<
    Omit<
      TemplateSetInput,
      'side' | 'pairNumber' | 'roundNumber'
    >
  >,
): SetDraft[] {
  const target = drafts.find(
    draft => draft.draftId === draftId,
  );

  if (!target || !target.sets[setIndex]) {
    throw new Error('Подход не найден');
  }

  return drafts.map(draft => {
    if (draft.draftId !== draftId) {
      return draft;
    }

    return {
      ...draft,
      sets: draft.sets.map((set, index) =>
        index === setIndex
          ? { ...set, ...patch }
          : set,
      ),
    };
  });
}

export function removeSetDraft(
  drafts: SetDraft[],
  draftId: string,
): SetDraft[] {
  return drafts.filter(
    draft => draft.draftId !== draftId,
  );
}

export function moveSetDraft(
  drafts: SetDraft[],
  fromIndex: number,
  toIndex: number,
): SetDraft[] {
  if (
    !Number.isInteger(fromIndex) ||
    !Number.isInteger(toIndex) ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= drafts.length ||
    toIndex >= drafts.length
  ) {
    throw new Error('Некорректная позиция подхода');
  }

  if (fromIndex === toIndex) {
    return drafts;
  }

  const source = drafts[fromIndex];
  const target = drafts[toIndex];

  if (
    source.sets[0]?.roundNumber !==
    target.sets[0]?.roundNumber
  ) {
    throw new Error(
      'Нельзя перемещать подход между раундами',
    );
  }

  const next = [...drafts];

  const [moved] = next.splice(fromIndex, 1);

  next.splice(toIndex, 0, moved);

  return next;
}

export function normalizeSetDrafts(
  drafts: SetDraft[],
): TemplateSetInput[] {
  let pairNumber = 0;

  const ordered = [...drafts].sort(
    (a, b) =>
      (a.sets[0]?.roundNumber ?? 0) -
      (b.sets[0]?.roundNumber ?? 0),
  );

  return ordered.flatMap(draft => {
    const isPair =
      draft.sets.length === 2 &&
      draft.sets.some(
        set => set.side === ExerciseSide.LEFT,
      ) &&
      draft.sets.some(
        set => set.side === ExerciseSide.RIGHT,
      );

    const currentPair = isPair
      ? ++pairNumber
      : null;

    const sets = isPair
      ? [...draft.sets].sort(
          (a, b) =>
            Number(a.side === ExerciseSide.RIGHT) -
            Number(b.side === ExerciseSide.RIGHT),
        )
      : draft.sets;

    return sets.map(set => ({
      ...set,
      pairNumber: currentPair,
    }));
  });
}

export function getRepetitionMode(
  set: TemplateSetInput,
): RepetitionMode {
  return set.repsMin === set.repsMax
    ? 'FIXED'
    : 'RANGE';
}

export function setFixedRepetitions(
  set: TemplateSetInput,
  repetitions: number | null,
): TemplateSetInput {
  return {
    ...set,
    repsMin: repetitions,
    repsMax: repetitions,
  };
}

export function setRepetitionRange(
  set: TemplateSetInput,
  min: number | null,
  max: number | null,
): TemplateSetInput {
  return {
    ...set,
    repsMin: min,
    repsMax: max,
  };
}

export function formatRepetitions(
  set: TemplateSetInput,
): string {
  const { repsMin, repsMax } = set;

  if (repsMin === null || repsMax === null) {
    return '—';
  }

  return repsMin === repsMax
    ? String(repsMin)
    : `${repsMin}–${repsMax}`;
}

export function getWeightSummary(
  set: TemplateSetInput,
  context: SetContext,
): WeightSummary {
  const empty: WeightSummary = {
    kind: 'NONE',
    totalKg: null,
    platesKg: null,
    barWeightKg: null,
    label: '—',
  };

  const weight = set.plannedWeightKg;

  if (!supportsWeight(context) || weight === null) {
    return empty;
  }

  if (context.exercise.loadType === LoadType.ASSISTED) {
    return {
      ...empty,
      kind: 'ASSISTED',
      label: `Помощь ${weight} кг`,
    };
  }

  switch (context.exercise.weightMode) {
    case WeightMode.PER_HAND: {
      const count = set.weightUnitCount;

      return {
        ...empty,
        kind: 'PER_HAND',
        totalKg:
          count === null
            ? null
            : weight * count,
        label:
          count === null
            ? `${weight} кг/гантель`
            : `${weight} кг × ${count}`,
      };
    }

    case WeightMode.PER_SIDE: {
      const platesKg = weight * 2;

      const barWeightKg =
        context.setup?.barWeightKg ?? null;

      return {
        ...empty,
        kind: 'PER_SIDE',
        platesKg,
        barWeightKg,
        totalKg:
          barWeightKg === null
            ? null
            : platesKg + barWeightKg,
        label:
          barWeightKg === null
            ? `${platesKg} кг + гриф`
            : `${platesKg + barWeightKg} кг`,
      };
    }

    case WeightMode.STACK:
      return {
        ...empty,
        kind: 'STACK',
        totalKg: weight,
        label: `${weight} кг (стек)`,
      };

    default:
      return {
        ...empty,
        kind: 'TOTAL',
        totalKg: weight,
        label: `${weight} кг`,
      };
  }
}

export function splitDuration(
  durationSec: number | null,
): {
  minutes: number | null;
  seconds: number | null;
} {
  if (durationSec === null) {
    return {
      minutes: null,
      seconds: null,
    };
  }

  return {
    minutes: Math.floor(durationSec / 60),
    seconds: durationSec % 60,
  };
}

export function combineDuration(
  minutes: number | null,
  seconds: number | null,
): number | null {
  if (minutes === null && seconds === null) {
    return null;
  }

  const m = minutes ?? 0;
  const s = seconds ?? 0;

  if (
    !Number.isSafeInteger(m) ||
    !Number.isSafeInteger(s) ||
    m < 0 ||
    s < 0 ||
    s > 59
  ) {
    throw new Error('Некорректная продолжительность');
  }

  const total = m * 60 + s;

  if (!Number.isSafeInteger(total)) {
    throw new Error('Слишком большая продолжительность');
  }

  return total;
}

export function metersToKilometers(
  meters: number | null,
): number | null {
  return meters === null
    ? null
    : meters / 1000;
}

export function kilometersToMeters(
  kilometers: number | null,
): number | null {
  if (kilometers === null) {
    return null;
  }

  if (
    !Number.isFinite(kilometers) ||
    kilometers < 0
  ) {
    throw new Error('Некорректная дистанция');
  }

  const meters = kilometers * 1000;

  if (!Number.isFinite(meters)) {
    throw new Error('Слишком большая дистанция');
  }

  return meters;
}
