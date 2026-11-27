
import { useState } from 'react';

import {
  ArrowLeftRight,
  Dumbbell,
} from 'lucide-react';

import type {
  Exercise,
} from '../../../entities/exercise/model';

interface AlternativeFormProps {
  sourceName: string;

  exercise: Exercise;

  disabled?: boolean;

  onSave: (
    comment: string,
    createReverse: boolean,
  ) => Promise<void>;

  onChangeExercise: () => void;

  onCancel: () => void;
}

export default function AlternativeForm({
  sourceName,
  exercise,
  disabled = false,
  onSave,
  onChangeExercise,
  onCancel,
}: AlternativeFormProps) {
  const [comment, setComment] =
    useState('');

  const [
    createReverse,
    setCreateReverse,
  ] = useState(true);

  const [isSaving, setIsSaving] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const isBusy =
    disabled || isSaving;

  async function handleSave() {
    if (isBusy) {
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      await onSave(
        comment.trim(),
        createReverse,
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Не удалось добавить альтернативу',
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form
      className="alternative-form"
      onSubmit={(event) => {
        event.preventDefault();
        void handleSave();
      }}
    >
      <h3>Добавление альтернативы</h3>

      <div className="alternative-selected">
        <Dumbbell size={24} />

        <div className="alternative-selected__content">
          <span className="alternative-muted">
            Выбранное упражнение
          </span>

          <strong>{exercise.name}</strong>
        </div>
      </div>

      <button
        type="button"
        className="alternative-button"
        disabled={isBusy}
        onClick={onChangeExercise}
      >
        Изменить выбор
      </button>

      <label className="alternative-field">
        <span>Комментарий</span>

        <textarea
          value={comment}
          rows={3}
          disabled={isBusy}
          placeholder="Когда использовать эту альтернативу"
          onChange={(event) =>
            setComment(event.target.value)
          }
        />
      </label>

      <label className="alternative-checkbox">
        <input
          type="checkbox"
          checked={createReverse}
          disabled={isBusy}
          onChange={(event) =>
            setCreateReverse(
              event.target.checked,
            )
          }
        />

        <span>
          Добавить обратную связь
        </span>
      </label>

      <div className="alternative-reverse-info">
        <ArrowLeftRight size={20} />

        <p>
          {createReverse
            ? `«${sourceName}» также станет альтернативой упражнения «${exercise.name}».`
            : 'Будет создана только прямая связь.'}
        </p>
      </div>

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
          onClick={onCancel}
        >
          Отмена
        </button>

        <button
          type="submit"
          className="alternative-button alternative-button--primary"
          disabled={isBusy}
        >
          {isSaving
            ? 'Сохранение...'
            : 'Добавить'}
        </button>
      </div>
    </form>
  );
}
