
import {
  BlockType,
} from '../../entities/workout-template/types';

import type {
  SetContext,
  SetDraft,
} from './types';

import {
  createDefaultSetDraft,
} from './set.utils';

export function isRoundBased(
  context: SetContext,
): boolean {
  return (
    context.blockType === BlockType.CIRCUIT ||
    context.blockType === BlockType.SUPERSET ||
    context.blockType === BlockType.INTERVAL
  );
}

export function getDraftRound(
  draft: SetDraft,
): number | null {
  return draft.sets[0]?.roundNumber ?? null;
}

export function getRoundDrafts(
  drafts: SetDraft[],
  round: number | null,
): SetDraft[] {
  return drafts.filter(
    draft => getDraftRound(draft) === round,
  );
}

function assertRound(
  context: SetContext,
  round: number | null,
): void {
  if (!isRoundBased(context)) {
    if (round !== null) {
      throw new Error(
        'Последовательный блок не имеет раундов',
      );
    }

    return;
  }

  if (
    round === null ||
    !Number.isSafeInteger(round) ||
    round < 1 ||
    round > context.rounds
  ) {
    throw new Error('Некорректный номер раунда');
  }
}

function copyDraft(
  draft: SetDraft,
  round: number | null,
): SetDraft {
  return {
    ...structuredClone(draft),
    draftId: crypto.randomUUID(),
    sets: draft.sets.map(set => ({
      ...set,
      roundNumber: round,
    })),
  };
}

export function replaceRoundDrafts(
  drafts: SetDraft[],
  round: number | null,
  replacement: SetDraft[],
): SetDraft[] {
  if (
    replacement.some(
      draft => getDraftRound(draft) !== round,
    )
  ) {
    throw new Error(
      'Подход относится к другому раунду',
    );
  }

  const next = drafts.filter(
    draft => getDraftRound(draft) !== round,
  );

  return [
    ...next,
    ...replacement,
  ].sort(
    (a, b) =>
      (getDraftRound(a) ?? 0) -
      (getDraftRound(b) ?? 0),
  );
}

export function addRoundSetDraft(
  drafts: SetDraft[],
  context: SetContext,
  round: number | null,
): SetDraft[] {
  assertRound(context, round);

  const current = getRoundDrafts(
    drafts,
    round,
  );

  const previous = current.at(-1);

  const next = previous
    ? copyDraft(previous, round)
    : createDefaultSetDraft(
        context,
        round ?? undefined,
      );

  return replaceRoundDrafts(
    drafts,
    round,
    [...current, next],
  );
}

export function duplicateRoundSetDraft(
  drafts: SetDraft[],
  draftId: string,
): SetDraft[] {
  const index = drafts.findIndex(
    draft => draft.draftId === draftId,
  );

  if (index === -1) {
    throw new Error('Подход не найден');
  }

  const source = drafts[index];

  const next = [...drafts];

  next.splice(
    index + 1,
    0,
    copyDraft(
      source,
      getDraftRound(source),
    ),
  );

  return next;
}

export function moveRoundSetDraft(
  drafts: SetDraft[],
  draftId: string,
  direction: -1 | 1,
): SetDraft[] {
  const source = drafts.find(
    draft => draft.draftId === draftId,
  );

  if (!source) {
    throw new Error('Подход не найден');
  }

  const round = getDraftRound(source);

  const current = getRoundDrafts(
    drafts,
    round,
  );

  const index = current.findIndex(
    draft => draft.draftId === draftId,
  );

  const targetIndex = index + direction;

  if (
    targetIndex < 0 ||
    targetIndex >= current.length
  ) {
    return drafts;
  }

  const next = [...current];

  const [moved] = next.splice(index, 1);

  next.splice(targetIndex, 0, moved);

  return replaceRoundDrafts(
    drafts,
    round,
    next,
  );
}

export function applyRoundToAll(
  drafts: SetDraft[],
  context: SetContext,
  sourceRound: number,
): SetDraft[] {
  if (!isRoundBased(context)) {
    throw new Error(
      'Блок не поддерживает раунды',
    );
  }

  assertRound(context, sourceRound);

  const source = getRoundDrafts(
    drafts,
    sourceRound,
  );

  if (source.length === 0) {
    throw new Error(
      'Исходный раунд не содержит подходов',
    );
  }

  const result: SetDraft[] = [];

  for (
    let round = 1;
    round <= context.rounds;
    round++
  ) {
    if (round === sourceRound) {
      result.push(...source);
    } else {
      result.push(
        ...source.map(draft =>
          copyDraft(draft, round),
        ),
      );
    }
  }

  return result;
}
