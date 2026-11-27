
import type {
  UUID,
} from '../../entities/base';

import type {
  MediaSourceType,
} from '../../entities/exercise/types';

export interface ManagedVideo {
  id: UUID;

  sourceType: MediaSourceType;

  fileId: UUID | null;
  externalUrl: string | null;

  fileName: string | null;
  sizeBytes: number | null;
  durationSec: number | null;

  caption: string;
  sortOrder: number;

  isFileMissing: boolean;
}

export interface ExternalVideoFormProps {
  onSave: (
    externalUrl: string,
    caption: string,
  ) => Promise<void>;

  onCancel: () => void;

  disabled?: boolean;
}

export interface VideoManagementItemProps {
  video: ManagedVideo;

  index: number;
  total: number;

  isPlaying: boolean;
  disabled?: boolean;

  onTogglePlayer: () => void;

  onSaveCaption: (
    caption: string,
  ) => Promise<void>;

  onSaveUrl: (
    externalUrl: string,
  ) => Promise<void>;

  onMoveUp: () => Promise<void>;
  onMoveDown: () => Promise<void>;
  onRemove: () => Promise<void>;
}

export interface ExerciseVideoManagerProps {
  exerciseId: UUID;
  exerciseName: string;
  onClose: () => void;
}
