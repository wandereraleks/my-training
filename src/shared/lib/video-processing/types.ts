
export interface VideoMetadata {
  durationSec: number | null;
  width: number;
  height: number;
}

export interface ProcessedVideo {
  originalFileName: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  blob: Blob;
  metadata: VideoMetadata;
}
