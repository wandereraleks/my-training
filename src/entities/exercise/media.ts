
import type { OwnedEntity, UUID } from '../base';

import type {
  MediaType,
  MediaSourceType,
} from './types';

import type {
  ProcessedImage,
} from '../../shared/lib/image-processing/types';

import type {
  ProcessedVideo,
} from '../../shared/lib/video-processing/types';

export interface MediaFile extends OwnedEntity {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  blob: Blob;
}

export interface ExerciseMedia extends OwnedEntity {
  exerciseId: UUID;

  mediaType: MediaType;
  sourceType: MediaSourceType;

  fileId: UUID | null;
  externalUrl: string | null;
  thumbnailId: UUID | null;

  caption: string;
  sortOrder: number;
  isCover: boolean;

  durationSec: number | null;
}

export interface CreateMediaFileInput {
  fileName: string;
  blob: Blob;
}

export interface MediaStorageStats {
  totalFiles: number;
  totalSizeBytes: number;

  imageFiles: number;
  imageSizeBytes: number;

  videoFiles: number;
  videoSizeBytes: number;

  otherFiles: number;
  otherSizeBytes: number;
}

export interface AddExerciseImageInput {
  exerciseId: UUID;
  processedImage: ProcessedImage;
  caption?: string;
  isCover?: boolean;
}

export interface AddExerciseLocalVideoInput {
  exerciseId: UUID;
  processedVideo: ProcessedVideo;
  caption?: string;
}

export interface AddExerciseExternalVideoInput {
  exerciseId: UUID;
  externalUrl: string;
  caption?: string;
}
