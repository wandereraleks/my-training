
import {
  useState,
} from 'react';

import {
  ChevronUp,
  ChevronDown,
  Star,
  Trash2,
  Save,
  Maximize,
} from 'lucide-react';

import LocalImage from
  '../../photo-viewer/components/LocalImage';

import type {
  PhotoManagementItemProps,
} from '../types';

import '../photo-management.css';

export default function PhotoManagementItem({
  photo,
  index,
  total,
  disabled = false,
  onPreview,
  onSaveCaption,
  onMoveUp,
  onMoveDown,
  onSetCover,
  onRemove,
}: PhotoManagementItemProps) {
  const [caption, setCaption] =
    useState(photo.caption);

  const [isSaving, setIsSaving] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const hasChanges =
    caption.trim() !== photo.caption;

  const isDisabled =
    disabled || isSaving;

  async function handleSaveCaption() {
    if (!hasChanges || isDisabled) {
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      const normalizedCaption =
        caption.trim();

      await onSaveCaption(
        normalizedCaption,
      );

      setCaption(normalizedCaption);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Не удалось сохранить подпись',
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleRemove() {
    if (isDisabled) {
      return;
    }

    const confirmed = window.confirm(
      'Удалить эту фотографию?',
    );

    if (confirmed) {
      await onRemove();
    }
  }

  return (
    <article className="managed-photo-card">
      <div className="managed-photo-header">
        <button
          type="button"
          className="managed-photo-preview"
          aria-label={
            `Открыть фотографию ${index + 1}`
          }
          disabled={isDisabled}
          onClick={onPreview}
        >
          <LocalImage
            fileId={
              photo.thumbnailId ??
              photo.fileId
            }
            alt={
              photo.caption ||
              `Фотография ${index + 1}`
            }
            className="managed-photo-thumbnail"
          />

          <span className="managed-photo-expand">
            <Maximize size={14} />
          </span>
        </button>

        <div className="managed-photo-info">
          <strong>
            Фото {index + 1}
          </strong>

          {photo.isCover ? (
            <span className="managed-photo-cover">
              <Star
                size={15}
                fill="currentColor"
              />
              Главная фотография
            </span>
          ) : (
            <span className="managed-photo-muted">
              Дополнительная фотография
            </span>
          )}
        </div>
      </div>

      <label className="managed-photo-field">
        <span>Подпись</span>

        <textarea
          rows={2}
          value={caption}
          disabled={isDisabled}
          placeholder="Добавить подпись"
          onChange={(event) =>
            setCaption(event.target.value)
          }
        />
      </label>

      {hasChanges && (
        <div className="managed-photo-caption-actions">
          <button
            type="button"
            className="photo-management-button"
            disabled={isDisabled}
            onClick={() => {
              setCaption(photo.caption);
              setError(null);
            }}
          >
            Отмена
          </button>

          <button
            type="button"
            className="photo-management-button photo-management-primary"
            disabled={isDisabled}
            onClick={() =>
              void handleSaveCaption()
            }
          >
            <Save size={16} />

            {isSaving
              ? 'Сохранение...'
              : 'Сохранить'}
          </button>
        </div>
      )}

      {error && (
        <p
          className="photo-management-error"
          role="alert"
        >
          {error}
        </p>
      )}

      <div className="managed-photo-actions">
        <button
          type="button"
          className="photo-management-icon-button"
          aria-label="Переместить выше"
          disabled={
            isDisabled || index === 0
          }
          onClick={() => void onMoveUp()}
        >
          <ChevronUp size={20} />
        </button>

        <button
          type="button"
          className="photo-management-icon-button"
          aria-label="Переместить ниже"
          disabled={
            isDisabled ||
            index === total - 1
          }
          onClick={() => void onMoveDown()}
        >
          <ChevronDown size={20} />
        </button>

        <div className="managed-photo-spacer" />

        <button
          type="button"
          className="photo-management-button"
          disabled={
            isDisabled || photo.isCover
          }
          onClick={() => void onSetCover()}
        >
          <Star
            size={16}
            fill={
              photo.isCover
                ? 'currentColor'
                : 'none'
            }
          />

          Главная
        </button>

        <button
          type="button"
          className="photo-management-icon-button photo-management-danger"
          aria-label="Удалить фотографию"
          disabled={isDisabled}
          onClick={() => void handleRemove()}
        >
          <Trash2 size={19} />
        </button>
      </div>
    </article>
  );
}
