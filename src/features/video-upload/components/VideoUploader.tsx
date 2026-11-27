
import {
  useRef,
  useState,
} from 'react';

import type {
  ChangeEvent,
} from 'react';

import {
  Film,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react';

import {
  VIDEO_FILE_ACCEPT,
} from '../../../shared/lib/video-processing/config';

import {
  videoProcessingService,
} from '../../../shared/lib/video-processing/video-processing.service';

import type {
  VideoUploaderProps,
  VideoUploadProgress,
  VideoUploadResult,
  VideoUploadError,
} from '../types';

import '../video-upload.css';

export default function VideoUploader({
  onUpload,
  onComplete,
  onProcessingChange,
  disabled = false,
}: VideoUploaderProps) {
  const inputRef =
    useRef<HTMLInputElement>(null);

  const processingRef =
    useRef(false);

  const [
    isProcessing,
    setIsProcessing,
  ] = useState(false);

  const [
    progress,
    setProgress,
  ] = useState<VideoUploadProgress | null>(
    null,
  );

  const [
    result,
    setResult,
  ] = useState<VideoUploadResult | null>(
    null,
  );

  async function handleFileSelection(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const files = Array.from(
      event.currentTarget.files ?? [],
    );

    event.currentTarget.value = '';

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

    setProgress({
      total: files.length,
      processed: 0,
      currentFileName: files[0].name,
    });

    const errors: VideoUploadError[] = [];

    let successful = 0;
    let processed = 0;

    try {
      onProcessingChange?.(true);

      for (const file of files) {
        setProgress({
          total: files.length,
          processed,
          currentFileName: file.name,
        });

        try {
          const video =
            await videoProcessingService.process(
              file,
            );

          await onUpload(video);

          successful += 1;
        } catch (error) {
          errors.push({
            fileName: file.name,

            message:
              error instanceof Error
                ? error.message
                : 'Не удалось загрузить видео',
          });
        }

        processed += 1;

        setProgress({
          total: files.length,
          processed,
          currentFileName: file.name,
        });
      }

      const uploadResult: VideoUploadResult = {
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
    <div className="video-uploader">
      <input
        ref={inputRef}
        type="file"
        accept={VIDEO_FILE_ACCEPT}
        multiple
        hidden
        disabled={disabled || isProcessing}
        onChange={handleFileSelection}
      />

      <button
        type="button"
        className="video-upload-button"
        disabled={disabled || isProcessing}
        onClick={() => inputRef.current?.click()}
      >
        {isProcessing ? (
          <LoaderCircle
            size={20}
            className="video-upload-spinner"
            aria-hidden="true"
          />
        ) : (
          <Film
            size={20}
            aria-hidden="true"
          />
        )}

        <span>
          {isProcessing
            ? 'Обработка видео…'
            : 'Выбрать видео из галереи'}
        </span>
      </button>

      <p className="video-upload-hint">
        MP4, MOV, WebM · до 100 МБ на файл.
        Видео сохраняется без сжатия.
      </p>

      {isProcessing && progress && (
        <div
          className="video-upload-progress"
          role="status"
          aria-live="polite"
        >
          <div className="video-upload-progress-header">
            <span>Обработка видео</span>

            <span>
              {progress.processed}/
              {progress.total}
            </span>
          </div>

          <progress
            className="video-upload-progress-bar"
            value={progress.processed}
            max={progress.total}
            aria-label="Прогресс загрузки видео"
          />

          <div className="video-upload-progress-details">
            <span className="video-upload-file-name">
              {progress.currentFileName}
            </span>

            <span>{progressPercent}%</span>
          </div>
        </div>
      )}

      {result && (
        <div
          className={
            result.failed > 0
              ? 'video-upload-result video-upload-result-warning'
              : 'video-upload-result video-upload-result-success'
          }
          role="status"
        >
          <div className="video-upload-result-header">
            {result.failed > 0 ? (
              <AlertCircle
                size={20}
                aria-hidden="true"
              />
            ) : (
              <CheckCircle2
                size={20}
                aria-hidden="true"
              />
            )}

            <strong>
              Загружено {result.successful}
              {' '}из {result.total} видео
            </strong>

            <button
              type="button"
              className="video-upload-dismiss"
              aria-label="Закрыть результат загрузки"
              onClick={() => setResult(null)}
            >
              <X
                size={18}
                aria-hidden="true"
              />
            </button>
          </div>

          {result.failed > 0 && (
            <div className="video-upload-errors">
              {result.errors.map(
                (error, index) => (
                  <div
                    key={`${error.fileName}-${index}`}
                    className="video-upload-error"
                  >
                    <strong>
                      {error.fileName}
                    </strong>

                    <span>
                      {error.message}
                    </span>
                  </div>
                ),
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
