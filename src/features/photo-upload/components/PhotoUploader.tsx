
import {
  useRef,
  useState,
} from 'react';

import type {
  ChangeEvent,
} from 'react';

import {
  Camera,
  Images,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react';

import {
  imageProcessingService,
} from '../../../shared/lib/image-processing/image-processing.service';

import type {
  PhotoUploaderProps,
  PhotoUploadProgress,
  PhotoUploadResult,
  PhotoUploadError,
} from '../types';

import '../photo-upload.css';

const ACCEPTED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.heic',
  '.heif',
].join(',');

export default function PhotoUploader({
  onUpload,
  onComplete,
  onProcessingChange,
  disabled = false,
}: PhotoUploaderProps) {
  const galleryInputRef =
    useRef<HTMLInputElement>(null);

  const cameraInputRef =
    useRef<HTMLInputElement>(null);

  const processingRef = useRef(false);

  const [isProcessing, setIsProcessing] =
    useState(false);

  const [progress, setProgress] =
    useState<PhotoUploadProgress | null>(
      null,
    );

  const [result, setResult] =
    useState<PhotoUploadResult | null>(
      null,
    );

  const isDisabled =
    disabled || isProcessing;

  async function processFiles(
    files: File[],
  ): Promise<void> {
    if (
      files.length === 0 ||
      processingRef.current ||
      disabled
    ) {
      return;
    }

    processingRef.current = true;

    setIsProcessing(true);
    setResult(null);

    const errors: PhotoUploadError[] = [];

    let successful = 0;

    try {
      onProcessingChange?.(true);

      for (
        let index = 0;
        index < files.length;
        index += 1
      ) {
        const file = files[index];

        setProgress({
          total: files.length,
          processed: index,
          currentFileName: file.name,
        });

        try {
          const processedImage =
            await imageProcessingService.process(
              file,
            );

          await onUpload(processedImage);

          successful += 1;
        } catch (error) {
          errors.push({
            fileName: file.name,

            message:
              error instanceof Error
                ? error.message
                : 'Не удалось сохранить фотографию',
          });
        }

        setProgress({
          total: files.length,
          processed: index + 1,
          currentFileName: file.name,
        });
      }

      const uploadResult: PhotoUploadResult = {
        total: files.length,
        successful,
        failed: errors.length,
        errors,
      };

      setResult(uploadResult);

      onComplete?.(uploadResult);
    } finally {
      processingRef.current = false;

      setIsProcessing(false);
      setProgress(null);

      onProcessingChange?.(false);
    }
  }

  function handleFileChange(
    event: ChangeEvent<HTMLInputElement>,
  ): void {
    const files = Array.from(
      event.currentTarget.files ?? [],
    );

    event.currentTarget.value = '';

    void processFiles(files);
  }

  const progressPercent =
    progress && progress.total > 0
      ? Math.round(
          (
            progress.processed /
            progress.total
          ) * 100,
        )
      : 0;

  return (
    <section
      className="photo-uploader"
      aria-label="Загрузка фотографий"
      aria-busy={isProcessing}
    >
      <input
        ref={galleryInputRef}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES}
        multiple
        hidden
        disabled={isDisabled}
        onChange={handleFileChange}
      />

      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        disabled={isDisabled}
        onChange={handleFileChange}
      />

      <div className="photo-upload-actions">
        <button
          type="button"
          className="photo-upload-button"
          disabled={isDisabled}
          onClick={() =>
            cameraInputRef.current?.click()
          }
        >
          <Camera size={28} />

          <span className="photo-upload-title">
            Сделать фото
          </span>

          <span className="photo-upload-hint">
            Камера телефона
          </span>
        </button>

        <button
          type="button"
          className="photo-upload-button"
          disabled={isDisabled}
          onClick={() =>
            galleryInputRef.current?.click()
          }
        >
          <Images size={28} />

          <span className="photo-upload-title">
            Из галереи
          </span>

          <span className="photo-upload-hint">
            Одно или несколько фото
          </span>
        </button>
      </div>

      <p className="photo-upload-formats">
        JPEG, PNG, WebP, HEIC, HEIF
        {' · '}
        до 50 МБ на файл
      </p>

      {isProcessing && progress && (
        <div
          className="photo-upload-progress"
          role="status"
          aria-live="polite"
        >
          <div className="photo-upload-progress-header">
            <LoaderCircle
              size={20}
              className="photo-upload-spinner"
            />

            <strong>
              Обработка фотографий
            </strong>

            <span>
              {progress.processed}/
              {progress.total}
            </span>
          </div>

          <progress
            className="photo-upload-progress-bar"
            max={100}
            value={progressPercent}
            aria-label="Прогресс загрузки"
          />

          <div className="photo-upload-filename">
            {progress.currentFileName}
          </div>

          <p className="photo-upload-hint">
            Не закрывайте приложение до
            завершения обработки.
          </p>
        </div>
      )}

      {result && (
        <div
          className={
            result.failed > 0
              ? 'photo-upload-result photo-upload-result-warning'
              : 'photo-upload-result photo-upload-result-success'
          }
          role={
            result.failed > 0
              ? 'alert'
              : 'status'
          }
        >
          <div className="photo-upload-result-header">
            {result.failed > 0 ? (
              <AlertCircle size={22} />
            ) : (
              <CheckCircle2 size={22} />
            )}

            <strong>
              {result.failed > 0
                ? `Добавлено ${result.successful} из ${result.total}`
                : `Добавлено фотографий: ${result.successful}`}
            </strong>

            <button
              type="button"
              className="photo-upload-dismiss"
              aria-label="Закрыть сообщение"
              onClick={() => setResult(null)}
            >
              <X size={18} />
            </button>
          </div>

          {result.errors.length > 0 && (
            <ul className="photo-upload-errors">
              {result.errors.map(
                (error, index) => (
                  <li
                    key={`${error.fileName}-${index}`}
                  >
                    <strong>
                      {error.fileName}
                    </strong>

                    <span>
                      {error.message}
                    </span>
                  </li>
                ),
              )}
            </ul>
          )}

          {result.failed > 0 &&
            result.successful > 0 && (
              <p className="photo-upload-hint">
                Остальные фотографии
                успешно сохранены.
              </p>
            )}
        </div>
      )}
    </section>
  );
}
