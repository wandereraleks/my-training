

import type {
  ProcessedImage,
} from '../../shared/lib/image-processing/types';

export interface PhotoUploadProgress {
  total: number;
  processed: number;
  currentFileName: string;
}

export interface PhotoUploadError {
  fileName: string;
  message: string;
}

export interface PhotoUploadResult {
  total: number;
  successful: number;
  failed: number;
  errors: PhotoUploadError[];
}

export interface PhotoUploaderProps {
  onUpload: (
    image: ProcessedImage,
  ) => Promise<void>;

  onComplete?: (
    result: PhotoUploadResult,
  ) => void;

  onProcessingChange?: (
    isProcessing: boolean,
  ) => void;

  disabled?: boolean;
}
