
import type {
  ProcessedVideo,
  VideoMetadata,
} from './types';

import {
  MAX_VIDEO_SIZE_BYTES,
  VIDEO_METADATA_TIMEOUT_MS,
  SUPPORTED_VIDEO_MIME_TYPES,
  SUPPORTED_VIDEO_EXTENSIONS,
  VIDEO_MIME_BY_EXTENSION,
} from './config';

class VideoProcessingService {
  async process(
    file: File,
  ): Promise<ProcessedVideo> {
    const mimeType = this.validateFile(file);

    const blob =
      file.type === mimeType
        ? file
        : file.slice(
            0,
            file.size,
            mimeType,
          );

    const metadata =
      await this.readMetadata(blob);

    return {
      originalFileName: file.name,
      fileName: file.name,
      mimeType,
      sizeBytes: blob.size,
      blob,
      metadata,
    };
  }

  private validateFile(
    file: File,
  ): string {
    if (file.size === 0) {
      throw new Error(
        'Выбранный видеофайл пуст',
      );
    }

    if (file.size > MAX_VIDEO_SIZE_BYTES) {
      throw new Error(
        'Размер видео превышает 100 МБ',
      );
    }

    const fileName =
      file.name.toLowerCase();

    const mimeType =
      file.type.toLowerCase();

    const extension =
      SUPPORTED_VIDEO_EXTENSIONS.find(
        (item) => fileName.endsWith(item),
      );

    const isSupportedMime =
      SUPPORTED_VIDEO_MIME_TYPES.some(
        (item) => item === mimeType,
      );

    if (isSupportedMime) {
      return mimeType;
    }

    if (
      extension &&
      (
        !mimeType ||
        mimeType === 'application/octet-stream'
      )
    ) {
      return VIDEO_MIME_BY_EXTENSION[extension];
    }

    throw new Error(
      'Неподдерживаемый формат видео. ' +
      'Используйте MP4, MOV или WebM.',
    );
  }

  private readMetadata(
    blob: Blob,
  ): Promise<VideoMetadata> {
    return new Promise((resolve, reject) => {
      const video =
        document.createElement('video');

      const url =
        URL.createObjectURL(blob);

      let isSettled = false;

      function cleanup() {
        clearTimeout(timeoutId);

        video.removeEventListener(
          'loadeddata',
          handleLoadedData,
        );

        video.removeEventListener(
          'error',
          handleError,
        );

        video.pause();
        video.removeAttribute('src');
        video.load();

        URL.revokeObjectURL(url);
      }

      function fail(message: string) {
        if (isSettled) {
          return;
        }

        isSettled = true;

        cleanup();

        reject(new Error(message));
      }

      function handleLoadedData() {
        if (isSettled) {
          return;
        }

        if (
          video.videoWidth <= 0 ||
          video.videoHeight <= 0
        ) {
          fail(
            'Файл не содержит доступной видеодорожки',
          );

          return;
        }

        const durationSec =
          Number.isFinite(video.duration) &&
          video.duration > 0
            ? video.duration
            : null;

        const metadata: VideoMetadata = {
          durationSec,
          width: video.videoWidth,
          height: video.videoHeight,
        };

        isSettled = true;

        cleanup();

        resolve(metadata);
      }

      function handleError() {
        fail(
          'Не удалось открыть видео. ' +
          'Возможно, файл повреждён ' +
          'или его кодек не поддерживается браузером.',
        );
      }

      video.preload = 'auto';
      video.muted = true;
      video.playsInline = true;

      const timeoutId = setTimeout(() => {
        fail(
          'Не удалось прочитать видео ' +
          'за отведённое время',
        );
      }, VIDEO_METADATA_TIMEOUT_MS);

      video.addEventListener(
        'loadeddata',
        handleLoadedData,
      );

      video.addEventListener(
        'error',
        handleError,
      );

      video.src = url;
      video.load();
    });
  }
}

export const videoProcessingService =
  new VideoProcessingService();
