
import type { OwnedEntity, UUID } from '../base';
import type { MediaType, MediaSourceType } from './types';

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
