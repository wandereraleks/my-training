
import type {
  BlockType,
} from '../../entities/workout-template/types';

import type {
  TemplateBlockInput,
} from '../../entities/workout-template/inputs';

import {
  BLOCK_TYPE_LABELS,
  getDefaultRounds,
  isRoundBlock,
} from './block.config';

import type { TemplateBlockDraft } from './types';

export function createBlock(
  blockType: BlockType,
): TemplateBlockInput {
  return {
    name: BLOCK_TYPE_LABELS[blockType],
    blockType,
    rounds: getDefaultRounds(blockType),
    restBetweenExercisesSec: null,
    restBetweenRoundsSec: null,
    restAfterBlockSec: null,
    exercises: [],
  };
}

export function createBlockDraft(
  block: TemplateBlockInput,
): TemplateBlockDraft {
  return {
    draftId: crypto.randomUUID(),
    block,
  };
}

export function createBlockDrafts(
  blocks: TemplateBlockInput[],
): TemplateBlockDraft[] {
  return blocks.map(createBlockDraft);
}

export function changeBlockType(
  block: TemplateBlockInput,
  nextType: BlockType,
): TemplateBlockInput {
  if (block.blockType === nextType) {
    return block;
  }

  if (block.exercises.length > 0) {
    throw new Error(
      'Нельзя изменить тип блока, содержащего упражнения',
    );
  }

  const usesDefaultName =
    !block.name.trim() ||
    block.name === BLOCK_TYPE_LABELS[block.blockType];

  return {
    ...block,
    blockType: nextType,
    name: usesDefaultName
      ? BLOCK_TYPE_LABELS[nextType]
      : block.name,
    rounds: getDefaultRounds(nextType),

    restBetweenExercisesSec:
      nextType === 'STRETCHING'
        ? null
        : block.restBetweenExercisesSec,

    restBetweenRoundsSec: isRoundBlock(nextType)
      ? block.restBetweenRoundsSec
      : null,

    restAfterBlockSec:
      nextType === 'STRETCHING'
        ? null
        : block.restAfterBlockSec,
  };
}

export function countRemovedRoundSets(
  block: TemplateBlockInput,
  nextRounds: number,
): number {
  return block.exercises.reduce(
    (total, exercise) =>
      total +
      exercise.sets.filter(
        set =>
          set.roundNumber !== null &&
          set.roundNumber > nextRounds,
      ).length,
    0,
  );
}

export function changeBlockRounds(
  block: TemplateBlockInput,
  nextRounds: number,
): TemplateBlockInput {
  if (!isRoundBlock(block.blockType)) {
    throw new Error(
      'Этот тип блока не поддерживает раунды',
    );
  }

  if (
    !Number.isSafeInteger(nextRounds) ||
    nextRounds < 1
  ) {
    throw new Error(
      'Количество раундов должно быть целым числом от 1',
    );
  }

  if (nextRounds === block.rounds) {
    return block;
  }

  return {
    ...block,
    rounds: nextRounds,

    exercises: block.exercises.map(exercise => {
      if (nextRounds < block.rounds) {
        return {
          ...exercise,
          sets: exercise.sets.filter(
            set =>
              set.roundNumber === null ||
              set.roundNumber <= nextRounds,
          ),
        };
      }

      const lastRoundSets = exercise.sets.filter(
        set => set.roundNumber === block.rounds,
      );

      const sets = [...exercise.sets];

      let lastPairNumber = sets.reduce(
        (max, set) =>
          Math.max(max, set.pairNumber ?? 0),
        0,
      );

      for (
        let round = block.rounds + 1;
        round <= nextRounds;
        round++
      ) {
        const pairNumbers = new Map<number, number>();

        for (const set of lastRoundSets) {
          let pairNumber = set.pairNumber;

          if (pairNumber !== null) {
            if (!pairNumbers.has(pairNumber)) {
              lastPairNumber++;
              pairNumbers.set(
                pairNumber,
                lastPairNumber,
              );
            }

            pairNumber =
              pairNumbers.get(pairNumber)!;
          }

          sets.push({
            ...set,
            roundNumber: round,
            pairNumber,
          });
        }
      }

      return {
        ...exercise,
        sets,
      };
    }),
  };
}

export function normalizeBlocks(
  blocks: TemplateBlockInput[],
): TemplateBlockInput[] {
  return blocks.map(block => {
    const normalized = {
      ...block,
      name:
        block.name.trim() ||
        BLOCK_TYPE_LABELS[block.blockType],
    };

    if (
      block.blockType === 'STRETCHING' &&
      block.exercises.length === 0
    ) {
      return {
        ...normalized,
        rounds: 1,
        restBetweenExercisesSec: null,
        restBetweenRoundsSec: null,
        restAfterBlockSec: null,
      };
    }

    return normalized;
  });
}
