
import {
  DEFAULT_IMAGE_PROCESSING_OPTIONS,
  SUPPORTED_IMAGE_MIME_TYPES,
  SUPPORTED_IMAGE_EXTENSIONS,
  MAX_IMAGE_FILE_SIZE_BYTES,
} from './config';

import type {
  ImageProcessingOptions,
  ProcessedImage,
  ProcessedImageFile,
} from './types';

class ImageProcessingService {
  async process(
    file: File,
    options: Partial<ImageProcessingOptions> = {},
  ): Promise<ProcessedImage> {
    this.validateFile(file);

    const config = {
      ...DEFAULT_IMAGE_PROCESSING_OPTIONS,
      ...options,
    };

    const sourceImage =
      await this.decodeImage(file);

    const baseName = file.name.replace(
      /\.[^.]+$/,
      '',
    );

    const image = await this.resizeImage(
      sourceImage,
      config.maxSize,
      config.quality,
      `${baseName}.jpg`,
    );

    const thumbnail = await this.resizeImage(
      sourceImage,
      config.thumbnailMaxSize,
      config.thumbnailQuality,
      `${baseName}-thumbnail.jpg`,
    );

    return {
      originalFileName: file.name,
      originalSizeBytes: file.size,
      image,
      thumbnail,
    };
  }

  private validateFile(file: File): void {
    if (file.size === 0) {
      throw new Error(
        'Выбранный файл пуст',
      );
    }

    if (
      file.size > MAX_IMAGE_FILE_SIZE_BYTES
    ) {
      throw new Error(
        'Размер фотографии превышает 50 МБ',
      );
    }

    const extension =
      file.name
        .split('.')
        .pop()
        ?.toLowerCase() ?? '';

    const supportedMimeType =
      SUPPORTED_IMAGE_MIME_TYPES.includes(
        file.type.toLowerCase(),
      );

    const supportedExtension =
      SUPPORTED_IMAGE_EXTENSIONS.includes(
        extension,
      );

    if (
      !supportedMimeType &&
      !supportedExtension
    ) {
      throw new Error(
        'Неподдерживаемый формат изображения',
      );
    }
  }

  private isHeic(file: File): boolean {
    const mimeType =
      file.type.toLowerCase();

    return (
      mimeType === 'image/heic' ||
      mimeType === 'image/heif' ||
      /\.(heic|heif)$/i.test(file.name)
    );
  }

  private async decodeImage(
    file: File,
  ): Promise<HTMLImageElement> {
    try {
      return await this.loadImage(file);
    } catch {
      if (!this.isHeic(file)) {
        throw new Error(
          'Не удалось открыть изображение',
        );
      }

      try {
        const converted =
          await this.convertHeic(file);

        return await this.loadImage(
          converted,
        );
      } catch {
        throw new Error(
          'Не удалось обработать HEIC/HEIF',
        );
      }
    }
  }

  private async convertHeic(
    file: File,
  ): Promise<Blob> {
    const { default: heic2any } =
      await import('heic2any');

    const result = await heic2any({
      blob: file,
      toType: 'image/jpeg',
      quality: 0.95,
    });

    const converted = Array.isArray(result)
      ? result[0]
      : result;

    if (!converted || converted.size === 0) {
      throw new Error(
        'Ошибка конвертации HEIC',
      );
    }

    return converted;
  }

  private async loadImage(
    blob: Blob,
  ): Promise<HTMLImageElement> {
    const url = URL.createObjectURL(blob);

    try {
      const image = new Image();

      await new Promise<void>(
        (resolve, reject) => {
          image.onload = () => resolve();

          image.onerror = () =>
            reject(
              new Error(
                'Ошибка декодирования изображения',
              ),
            );

          image.src = url;
        },
      );

      return image;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  private async resizeImage(
    source: HTMLImageElement,
    maxSize: number,
    quality: number,
    fileName: string,
  ): Promise<ProcessedImageFile> {
    const originalWidth =
      source.naturalWidth;

    const originalHeight =
      source.naturalHeight;

    if (
      originalWidth <= 0 ||
      originalHeight <= 0
    ) {
      throw new Error(
        'Некорректный размер изображения',
      );
    }

    const scale = Math.min(
      1,
      maxSize /
        Math.max(
          originalWidth,
          originalHeight,
        ),
    );

    const width = Math.max(
      1,
      Math.round(originalWidth * scale),
    );

    const height = Math.max(
      1,
      Math.round(originalHeight * scale),
    );

    const canvas =
      document.createElement('canvas');

    canvas.width = width;
    canvas.height = height;

    try {
      const context =
        canvas.getContext('2d');

      if (!context) {
        throw new Error(
          'Canvas API недоступен',
        );
      }

      context.fillStyle = '#ffffff';

      context.fillRect(
        0,
        0,
        width,
        height,
      );

      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';

      context.drawImage(
        source,
        0,
        0,
        width,
        height,
      );

      const blob = await new Promise<Blob>(
        (resolve, reject) => {
          canvas.toBlob(
            (result) => {
              if (result) {
                resolve(result);
              } else {
                reject(
                  new Error(
                    'Ошибка сжатия изображения',
                  ),
                );
              }
            },
            'image/jpeg',
            quality,
          );
        },
      );

      return {
        blob,
        fileName,
        mimeType: blob.type,
        sizeBytes: blob.size,
        width,
        height,
      };
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
  }
}

export const imageProcessingService =
  new ImageProcessingService();
