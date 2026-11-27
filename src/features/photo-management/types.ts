
import type {
  UUID,
} from '../../entities/base';

import type {
  PhotoItem,
} from '../photo-viewer/types';

export interface ManagedPhoto extends PhotoItem {
  isCover: boolean;
  sortOrder: number;
}

export interface PhotoManagementItemProps {
  photo: ManagedPhoto;
  index: number;
  total: number;
  disabled?: boolean;

  onPreview: () => void;

  onSaveCaption: (
    caption: string,
  ) => Promise<void>;

  onMoveUp: () => Promise<void>;
  onMoveDown: () => Promise<void>;

  onSetCover: () => Promise<void>;
  onRemove: () => Promise<void>;
}

export interface ExercisePhotoManagerProps {
  exerciseId: UUID;
  exerciseName: string;
  onClose: () => void;
}
