import type { UUID } from '../../entities/base';

export interface ExerciseManagementActions {
  canMoveUp: boolean;
  canMoveDown: boolean;
  onReplace: () => void;
  onExclude: () => void;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

export type ExerciseManagementAction =
  | {
      type: 'ADD';
      blockId: UUID;
      roundNumber: number | null;
    }
  | {
      type: 'REPLACE' | 'EXCLUDE' | 'REMOVE';
      blockId: UUID;
      exerciseId: UUID;
    };
