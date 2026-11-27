
import {
  useState,
} from 'react';

import type {
  FormEvent,
} from 'react';

import {
  Link,
  LoaderCircle,
} from 'lucide-react';

import type {
  ExternalVideoFormProps,
} from '../types';

export default function ExternalVideoForm({
  onSave,
  onCancel,
  disabled = false,
}: ExternalVideoFormProps) {
  const [externalUrl, setExternalUrl] =
    useState('');

  const [caption, setCaption] =
    useState('');

  const [isSaving, setIsSaving] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (disabled || isSaving) {
      return;
    }

    setError(null);

    const value = externalUrl.trim();

    let parsedUrl: URL;

    try {
      parsedUrl = new URL(value);
    } catch {
      setError(
        'Введите корректную ссылку на видео',
      );

      return;
    }

    if (parsedUrl.protocol !== 'https:') {
      setError(
        'Допускаются только HTTPS-ссылки',
      );

      return;
    }

    if (
      parsedUrl.username ||
      parsedUrl.password
    ) {
      setError(
        'Ссылка не должна содержать логин или пароль',
      );

      return;
    }

    setIsSaving(true);

    try {
      await onSave(
        parsedUrl.href,
        caption.trim(),
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Не удалось сохранить ссылку',
      );
    } finally {
      setIsSaving(false);
    }
  }

  const isBusy = disabled || isSaving;

  return (
    <form
      className="external-video-form"
      onSubmit={handleSubmit}
      noValidate
    >
      <div className="external-video-form-title">
        <Link size={20} />

        <strong>
          Добавить внешнее видео
        </strong>
      </div>

      <label className="video-management-field">
        <span>Ссылка на видео *</span>

        <input
          type="url"
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="https://..."
          value={externalUrl}
          disabled={isBusy}
          onChange={(event) =>
            setExternalUrl(
              event.target.value,
            )
          }
        />
      </label>

      <label className="video-management-field">
        <span>Подпись</span>

        <textarea
          rows={2}
          placeholder="Описание видео"
          value={caption}
          disabled={isBusy}
          onChange={(event) =>
            setCaption(event.target.value)
          }
        />
      </label>

      <p className="video-management-hint">
        Видео будет открываться на исходном
        ресурсе. Для просмотра потребуется
        интернет.
      </p>

      {error && (
        <p
          className="video-management-error"
          role="alert"
        >
          {error}
        </p>
      )}

      <div className="video-management-actions">
        <button
          type="button"
          className="video-management-button"
          disabled={isBusy}
          onClick={onCancel}
        >
          Отмена
        </button>

        <button
          type="submit"
          className="video-management-button video-management-primary"
          disabled={
            isBusy ||
            !externalUrl.trim()
          }
        >
          {isSaving && (
            <LoaderCircle
              size={18}
              className="video-management-spinner"
            />
          )}

          Сохранить
        </button>
      </div>
    </form>
  );
}
