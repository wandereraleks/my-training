
import { useState } from 'react';

import {
  Archive,
  ArrowDown,
  ArrowUp,
  Dumbbell,
  Pencil,
  Trash2,
} from 'lucide-react';

import type {
  ExerciseAlternativeItem,
} from '../../../db/repositories/exercise-alternative.repository';

interface AlternativeCardProps {
  item: ExerciseAlternativeItem;

  index: number;

  total: number;

  disabled?: boolean;

  onSaveComment: (
    comment: string,
  ) => Promise<void>;

  onMoveUp: () => Promise<void>;

  onMoveDown: () => Promise<void>;

  onRemove: () => Promise<void>;
}

export default function AlternativeCard({
  item,
  index,
  total,
  disabled = false,
  onSaveComment,
  onMoveUp,
  onMoveDown,
  onRemove,
}: AlternativeCardProps) {
  const { relation, exercise } = item;

  const [isEditing, setIsEditing] =
    useState(false);

  const [comment, setComment] =
    useState(relation.comment);

  const [isSaving, setIsSaving] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const isBusy =
    disabled || isSaving;

  function startEditing() {
    setComment(relation.comment);
    setError(null);
    setIsEditing(true);
  }

  function cancelEditing() {
    setComment(relation.comment);
    setError(null);
    setIsEditing(false);
  }

  async function handleSave() {
    if (isBusy) {
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      await onSaveComment(
        comment.trim(),
      );

      setIsEditing(false);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Не удалось сохранить комментарий',
      );
    } finally {
      setIsSaving(false);
    }
  }

  function handleRemove() {
    const confirmed = window.confirm(
      `Удалить «${exercise.name}» из списка альтернатив?\n\nСамо упражнение и обратная связь не будут удалены.`,
    );

    if (confirmed) {
      void onRemove();
    }
  }

  return (
    <article className="alternative-card">
      <div className="alternative-card__header">
        <div className="alternative-card__icon">
          <Dumbbell size={22} />
        </div>

        <div className="alternative-card__content">
          <strong>{exercise.name}</strong>

          <span className="alternative-muted">
            Приоритет: {relation.priority}
          </span>

          {exercise.isArchived && (
            <span className="alternative-archived">
              <Archive size={14} />
              В архиве
            </span>
          )}
        </div>
      </div>

      {isEditing ? (
        <div className="alternative-comment-editor">
          <label className="alternative-field">
            <span>Комментарий</span>

            <textarea
              value={comment}
              rows={3}
              disabled={isBusy}
              placeholder="Комментарий к замене"
              onChange={(event) =>
                setComment(
                  event.target.value,
                )
              }
            />
          </label>

          {error && (
            <div
              className="alternative-error"
              role="alert"
            >
              {error}
            </div>
          )}

          <div className="alternative-actions">
            <button
              type="button"
              className="alternative-button"
              disabled={isBusy}
              onClick={cancelEditing}
            >
              Отмена
            </button>

            <button
              type="button"
              className="alternative-button alternative-button--primary"
              disabled={
                isBusy ||
                comment.trim() ===
                  relation.comment
              }
              onClick={() =>
                void handleSave()
              }
            >
              {isSaving
                ? 'Сохранение...'
                : 'Сохранить'}
            </button>
          </div>
        </div>
      ) : (
        <>
          {relation.comment && (
            <p className="alternative-card__comment">
              {relation.comment}
            </p>
          )}

          {exercise.isArchived && (
            <p className="alternative-muted">
              Недоступно для замены
              до восстановления упражнения.
            </p>
          )}

          <div className="alternative-card__actions">
            <button
              type="button"
              className="alternative-icon-button"
              aria-label={`Переместить ${exercise.name} выше`}
              disabled={
                isBusy || index === 0
              }
              onClick={() =>
                void onMoveUp()
              }
            >
              <ArrowUp size={20} />
            </button>

            <button
              type="button"
              className="alternative-icon-button"
              aria-label={`Переместить ${exercise.name} ниже`}
              disabled={
                isBusy ||
                index === total - 1
              }
              onClick={() =>
                void onMoveDown()
              }
            >
              <ArrowDown size={20} />
            </button>

            <span className="alternative-spacer" />

            <button
              type="button"
              className="alternative-icon-button"
              aria-label="Редактировать комментарий"
              disabled={isBusy}
              onClick={startEditing}
            >
              <Pencil size={18} />
            </button>

            <button
              type="button"
              className="alternative-icon-button alternative-icon-button--danger"
              aria-label={`Удалить альтернативу ${exercise.name}`}
              disabled={isBusy}
              onClick={handleRemove}
            >
              <Trash2 size={19} />
            </button>
          </div>
        </>
      )}
    </article>
  );
}
