
import {
  useState,
} from 'react';

import {
  LoaderCircle,
  AlertCircle,
} from 'lucide-react';

import {
  useMediaUrl,
} from '../../photo-viewer/hooks/useMediaUrl';

import type {
  LocalVideoPlayerProps,
} from '../types';

import '../video-player.css';

export default function LocalVideoPlayer({
  fileId,
  caption,
  className = '',
}: LocalVideoPlayerProps) {
  const {
    url,
    isLoading,
    error,
  } = useMediaUrl(fileId);

  const [
    failedUrl,
    setFailedUrl,
  ] = useState<string | null>(null);

  const hasPlaybackError =
    url !== null &&
    failedUrl === url;

  const containerClassName =
    `local-video-player ${className}`.trim();

  if (isLoading) {
    return (
      <div className={containerClassName}>
        <div
          className="local-video-placeholder"
          role="status"
        >
          <LoaderCircle
            size={28}
            className="local-video-spinner"
            aria-hidden="true"
          />

          <span>
            Загрузка видео…
          </span>
        </div>
      </div>
    );
  }

  if (error || !url || hasPlaybackError) {
    return (
      <div className={containerClassName}>
        <div
          className="local-video-placeholder local-video-error"
          role="alert"
        >
          <AlertCircle
            size={28}
            aria-hidden="true"
          />

          <strong>
            Не удалось открыть видео
          </strong>

          <span>
            {hasPlaybackError
              ? 'Формат или кодек видео не поддерживается браузером либо файл повреждён.'
              : 'Видео недоступно в локальном хранилище.'}
          </span>
        </div>
      </div>
    );
  }

  return (
    <figure className={containerClassName}>
      <div className="local-video-frame">
        <video
          key={url}
          src={url}
          className="local-video-element"
          controls
          playsInline
          preload="metadata"
          aria-label={
            caption?.trim() ||
            'Видео упражнения'
          }
          onError={() => setFailedUrl(url)}
        >
          Ваш браузер не поддерживает
          воспроизведение видео.
        </video>
      </div>

      {caption?.trim() && (
        <figcaption className="local-video-caption">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
