
import type {
  ProcessedVideo,
} from '../../shared/lib/video-processing/types';

export interface VideoUploadProgress {
  total: number;
  processed: number;
  currentFileName: string;
}

export interface VideoUploadError {
  fileName: string;
  message: string;
}

export interface VideoUploadResult {
  total: number;
  successful: number;
  failed: number;
  errors: VideoUploadError[];
}

export interface VideoUploaderProps {
  onUpload: (
    video: ProcessedVideo,
  ) => Promise<void>;

  onComplete?: (
    result: VideoUploadResult,
  ) => void;

  onProcessingChange?: (
    isProcessing: boolean,
  ) => void;

  disabled?: boolean;
}
