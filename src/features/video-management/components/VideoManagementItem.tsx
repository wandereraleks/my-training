
import {
  useState,
} from 'react';

import {
  Film,
  ExternalLink,
  HardDrive,
  Globe,
  ArrowUp,
  ArrowDown,
  Trash2,
  Play,
  X,
  Pencil,
  Save,
  AlertCircle,
} from 'lucide-react';

import {
  MediaSourceType,
} from '../../../entities/exercise/types';

import {
  formatFileSize,
} from '../../../shared/lib/format-file-size';

import LocalVideoPlayer from
  '../../video-player/components/LocalVideoPlayer';

import type {
  VideoManagementItemProps,
} from '../types';

function formatDuration(
  durationSec: number | null,
): string | null {
  if (
    durationSec === null ||
    !Number.isFinite(durationSec) ||
    durationSec < 0
  ) {
    return null;
  }

  const seconds = Math.floor(durationSec);

  const hours = Math.floor(seconds / 3600);

  const minutes = Math.floor(
    (seconds % 3600) / 60,
  );

  const remainingSeconds =
    seconds % 60;

  const formattedSeconds =
    String(remainingSeconds).padStart(2, '0');

  if (hours > 0) {
    return (
      `${hours}:` +
      `${String(minutes).padStart(2, '0')}:` +
      formattedSeconds
    );
  }

  return `${minutes}:${formattedSeconds}`;
}

function getSafeExternalUrl(
  value: string | null,
): string | null {
  if (!value) {
    return null;
  }

  try {
    const url = new URL(value);

    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password
    ) {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
}

function getHostname(
  value: string | null,
): string {
  if (!value) {
    return 'Внешнее видео';
  }

  try {
    return new URL(value).hostname;
  } catch {
    return 'Внешнее видео';
  }
}

export default function VideoManagementItem({
  video,
  index,
  total,
  isPlaying,
  disabled = false,
  onTogglePlayer,
  onSaveCaption,
  onSaveUrl,
  onMoveUp,
  onMoveDown,
  onRemove,
}: VideoManagementItemProps) {
  const [caption, setCaption] =
    useState(video.caption);

  const [externalUrl, setExternalUrl] =
    useState(video.externalUrl ?? '');

  const [isEditingUrl, setIsEditingUrl] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const isLocal =
    video.sourceType === MediaSourceType.LOCAL;

  const safeExternalUrl =
    getSafeExternalUrl(video.externalUrl);

  const duration =
    formatDuration(video.durationSec);

  const hasCaptionChanges =
    caption.trim() !== video.caption;

  const title = isLocal
    ? video.fileName ?? 'Локальное видео'
    : getHostname(safeExternalUrl);

  const details = [
    duration,

    video.sizeBytes !== null
      ? formatFileSize(video.sizeBytes)
      : null,
  ]
    .filter(Boolean)
    .join(' · ');

  async function handleSaveCaption() {
    setError(null);

    try {
      await onSaveCaption(caption.trim());

      setCaption(caption.trim());
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Не удалось сохранить подпись',
      );
    }
  }

  async function handleSaveUrl() {
    setError(null);

    try {
      const validatedUrl =
        getSafeExternalUrl(
          externalUrl.trim(),
        );

      if (!validatedUrl) {
        throw new Error(
          'Введите корректную HTTPS-ссылку без логина и пароля',
        );
      }

      await onSaveUrl(validatedUrl);

      setExternalUrl(validatedUrl);
      setIsEditingUrl(false);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Не удалось изменить ссылку',
      );
    }
  }

  async function handleRemove() {
    const confirmed = window.confirm(
      isLocal
        ? 'Удалить видео из упражнения и локального хранилища?'
        : 'Удалить ссылку на видео?',
    );

    if (!confirmed) {
      return;
    }

    await onRemove();
  }

  return (
    <article className="video-management-item">
      <div className="video-management-item-header">
        <div className="video-management-thumbnail">
          {isLocal ? (
            <Film size={28} />
          ) : (
            <ExternalLink size={26} />
          )}
        </div>

        <div className="video-management-item-info">
          <strong>{title}</strong>

          {details && (
            <span>{details}</span>
          )}

          <div className="video-management-source">
            {isLocal ? (
              <HardDrive size={14} />
            ) : (
              <Globe size={14} />
            )}

            <span>
              {isLocal
                ? 'Доступно офлайн'
                : 'Требуется интернет'}
            </span>
          </div>
        </div>
      </div>

      {isLocal && video.isFileMissing && (
        <div
          className="video-management-error"
          role="alert"
        >
          <AlertCircle size={18} />

          <span>
            Файл отсутствует в локальном
            хранилище.
          </span>
        </div>
      )}

      {isLocal &&
        !video.isFileMissing &&
        video.fileId && (
          <button
            type="button"
            className="video-management-button"
            disabled={disabled}
            onClick={onTogglePlayer}
          >
            {isPlaying ? (
              <X size={18} />
            ) : (
              <Play size={18} />
            )}

            {isPlaying
              ? 'Закрыть видео'
              : 'Смотреть видео'}
          </button>
        )}

      {isLocal &&
        isPlaying &&
        video.fileId &&
        !video.isFileMissing && (
          <LocalVideoPlayer
            fileId={video.fileId}
          />
        )}

      {!isLocal && (
        <>
          {safeExternalUrl ? (
            <a
              className="video-management-button"
              href={safeExternalUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink size={18} />

              Открыть видео
            </a>
          ) : (
            <p
              className="video-management-error"
              role="alert"
            >
              Некорректная ссылка на видео
            </p>
          )}

          {!isEditingUrl ? (
            <button
              type="button"
              className="video-management-text-button"
              disabled={disabled}
              onClick={() => {
                setExternalUrl(
                  video.externalUrl ?? '',
                );

                setError(null);
                setIsEditingUrl(true);
              }}
            >
              <Pencil size={15} />

              Изменить ссылку
            </button>
          ) : (
            <div className="video-management-url-editor">
              <label className="video-management-field">
                <span>Ссылка на видео</span>

                <input
                  type="url"
                  inputMode="url"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  value={externalUrl}
                  disabled={disabled}
                  onChange={(event) =>
                    setExternalUrl(
                      event.target.value,
                    )
                  }
                />
              </label>

              <div className="video-management-actions">
                <button
                  type="button"
                  className="video-management-button"
                  disabled={disabled}
                  onClick={() => {
                    setExternalUrl(
                      video.externalUrl ?? '',
                    );

                    setIsEditingUrl(false);
                    setError(null);
                  }}
                >
                  Отмена
                </button>

                <button
                  type="button"
                  className="video-management-button video-management-primary"
                  disabled={
                    disabled ||
                    !externalUrl.trim()
                  }
                  onClick={handleSaveUrl}
                >
                  Сохранить
                </button>
              </div>
            </div>
          )}
        </>
      )}

      <label className="video-management-field">
        <span>Подпись</span>

        <textarea
          rows={2}
          value={caption}
          placeholder="Описание видео"
          disabled={disabled}
          onChange={(event) =>
            setCaption(event.target.value)
          }
        />
      </label>

      {hasCaptionChanges && (
        <div className="video-management-actions">
          <button
            type="button"
            className="video-management-button"
            disabled={disabled}
            onClick={() => {
              setCaption(video.caption);
              setError(null);
            }}
          >
            Отмена
          </button>

          <button
            type="button"
            className="video-management-button video-management-primary"
            disabled={disabled}
            onClick={handleSaveCaption}
          >
            <Save size={17} />

            Сохранить
          </button>
        </div>
      )}

      {error && (
        <p
          className="video-management-error"
          role="alert"
        >
          {error}
        </p>
      )}

      <div className="video-management-item-actions">
        <button
          type="button"
          className="video-management-icon-button"
          aria-label="Переместить видео выше"
          disabled={disabled || index === 0}
          onClick={onMoveUp}
        >
          <ArrowUp size={20} />
        </button>

        <button
          type="button"
          className="video-management-icon-button"
          aria-label="Переместить видео ниже"
          disabled={
            disabled ||
            index === total - 1
          }
          onClick={onMoveDown}
        >
          <ArrowDown size={20} />
        </button>

        <span className="video-management-position">
          {index + 1}/{total}
        </span>

        <button
          type="button"
          className="video-management-icon-button video-management-danger"
          aria-label="Удалить видео"
          disabled={disabled}
          onClick={handleRemove}
        >
          <Trash2 size={20} />
        </button>
      </div>
    </article>
  );
}
