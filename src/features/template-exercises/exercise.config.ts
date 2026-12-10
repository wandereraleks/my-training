
import {
  ActivityType,
} from '../../entities/exercise/types';

import {
  BlockType,
} from '../../entities/workout-template/types';

export const PREFERRED_ACTIVITY_BY_BLOCK: Record<
  BlockType,
  ActivityType
> = {
  [BlockType.WARMUP]: ActivityType.WARMUP,

  [BlockType.SEQUENTIAL]: ActivityType.STRENGTH,

  [BlockType.CIRCUIT]: ActivityType.STRENGTH,

  [BlockType.SUPERSET]: ActivityType.STRENGTH,

  [BlockType.INTERVAL]: ActivityType.CARDIO,

  [BlockType.CARDIO]: ActivityType.CARDIO,

  [BlockType.STRETCHING]: ActivityType.STRETCHING,
};

export function getPreferredActivityType(
  blockType: BlockType,
): ActivityType {
  return PREFERRED_ACTIVITY_BY_BLOCK[blockType];
}

export function getExerciseLimit(
  blockType: BlockType,
): number | null {
  return blockType === BlockType.SUPERSET
    ? 2
    : null;
}

export function canAddExercise(
  blockType: BlockType,
  exerciseCount: number,
): boolean {
  const limit = getExerciseLimit(blockType);

  return limit === null || exerciseCount < limit;
}
