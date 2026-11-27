
import type {
  ImageProcessingOptions,
} from './types';

export const DEFAULT_IMAGE_PROCESSING_OPTIONS:
  ImageProcessingOptions = {
    maxSize: 1600,
    quality: 0.85,

    thumbnailMaxSize: 320,
    thumbnailQuality: 0.75,
  };

export const SUPPORTED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
];

export const SUPPORTED_IMAGE_EXTENSIONS = [
  'jpg',
  'jpeg',
  'png',
  'webp',
  'heic',
  'heif',
];

export const MAX_IMAGE_FILE_SIZE_BYTES =
  50 * 1024 * 1024;
