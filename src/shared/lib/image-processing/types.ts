
export interface ImageProcessingOptions {
  maxSize: number;
  quality: number;
  thumbnailMaxSize: number;
  thumbnailQuality: number;
}

export interface ProcessedImageFile {
  blob: Blob;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
}

export interface ProcessedImage {
  originalFileName: string;
  originalSizeBytes: number;

  image: ProcessedImageFile;
  thumbnail: ProcessedImageFile;
}
