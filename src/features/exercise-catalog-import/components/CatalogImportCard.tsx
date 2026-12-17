import { useRef, useState } from 'react';

import type { ChangeEvent } from 'react';

import {
  FileArchive,
  Upload,
  CheckCircle2,
} from 'lucide-react';

import type {
  UUID,
} from '../../../entities/base';

import {
  readCatalogArchive,
  importCatalogArchive,
} from '../../../db/seeds/exercise-catalog/catalog.archive';

import type {
  CatalogArchive,
} from '../../../db/seeds/exercise-catalog/catalog.archive';

import {
  previewCatalogBatch,
} from '../../../db/seeds/exercise-catalog/catalog.preview';

import type {
  CatalogPreview,
  CatalogPreviewStatus,
} from '../../../db/seeds/exercise-catalog/catalog.preview';

import type {
  CatalogImportResult,
} from '../../../db/seeds/exercise-catalog/catalog.import';

import '../catalog-import.css';

interface Props {
  userId: UUID;
}

interface Selection {
  fileName: string;
  archive: CatalogArchive;
  preview: CatalogPreview;
}

type Phase = 'READING' | 'IMPORTING' | null;

const STATUS_LABELS: Record<
  CatalogPreviewStatus,
  string
> = {
  NEW: 'Новое',
  LINK: 'Связывание',
  EXISTS: 'Уже добавлено',
  CONFLICT: 'Конфликт',
};

export default function CatalogImportCard({
  userId,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const busyRef = useRef(false);

  const [phase, setPhase] =
    useState<Phase>(null);

  const [selection, setSelection] =
    useState<Selection | null>(null);

  const [result, setResult] =
    useState<CatalogImportResult | null>(null);

  const [error, setError] =
    useState('');

  const busy = phase !== null;

  async function selectFile(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.currentTarget.files?.[0];

    event.currentTarget.value = '';

    if (!file || busyRef.current) return;

    busyRef.current = true;
    setPhase('READING');
    setError('');
    setResult(null);
    setSelection(null);

    try {
      const archive = await readCatalogArchive(file);

      const preview = await previewCatalogBatch(
        userId,
        archive.batch,
      );

      setSelection({
        fileName: file.name,
        archive,
        preview,
      });
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Не удалось прочитать файл.',
      );
    } finally {
      busyRef.current = false;
      setPhase(null);
    }
  }

  function cancelSelection() {
    if (busyRef.current) return;

    setSelection(null);
    setError('');
    setResult(null);
  }

  async function confirmImport() {
    if (
      busyRef.current ||
      !selection ||
      selection.preview.alreadyImported ||
      selection.preview.conflictCount > 0 ||
      selection.preview.errors.length > 0
    ) {
      return;
    }

    busyRef.current = true;
    setPhase('IMPORTING');
    setError('');

    try {
      const imported = await importCatalogArchive(
        userId,
        selection.archive,
      );

      setResult(imported);
      setSelection(null);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Не удалось импортировать упражнения.',
      );
    } finally {
      busyRef.current = false;
      setPhase(null);
    }
  }

  const preview = selection?.preview;

  return (
    <section
      className="settings-card catalog-import"
      aria-busy={busy}
    >
      <div className="settings-card-heading">
        <FileArchive size={22} aria-hidden="true" />
        <h2>Импорт упражнений</h2>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".zip,application/zip,application/x-zip-compressed"
        hidden
        disabled={busy}
        onChange={event => {
          void selectFile(event);
        }}
      />

      <button
        type="button"
        className="catalog-import-button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
      >
        <Upload size={20} aria-hidden="true" />

        {selection
          ? 'Выбрать другой файл'
          : 'Выбрать ZIP-файл'}
      </button>

      {phase === 'READING' && (
        <p role="status">
          Проверка содержимого файла…
        </p>
      )}

      {selection && preview && (
        <>
          <div className="catalog-import-file">
            <FileArchive
              size={22}
              aria-hidden="true"
            />
            <strong>{selection.fileName}</strong>
          </div>

          <div className="catalog-import-stats">
            <div className="settings-field">
              <span>Всего упражнений</span>
              <strong>{preview.totalCount}</strong>
            </div>

            <div className="settings-field">
              <span>Новые</span>
              <strong>{preview.newCount}</strong>
            </div>

            <div className="settings-field">
              <span>Связать с существующими</span>
              <strong>{preview.linkedCount}</strong>
            </div>

            <div className="settings-field">
              <span>Уже добавлены</span>
              <strong>{preview.existingCount}</strong>
            </div>

            <div className="settings-field">
              <span>Фотографии к добавлению</span>
              <strong>{preview.newImageCount}</strong>
            </div>

            {preview.conflictCount > 0 && (
              <div className="settings-field">
                <span>Конфликты</span>
                <strong>{preview.conflictCount}</strong>
              </div>
            )}
          </div>

          {preview.newEquipment.length > 0 && (
            <div className="catalog-import-equipment">
              <strong>Новое оборудование</strong>

              <ul>
                {preview.newEquipment.map(name => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
            </div>
          )}

          <details className="catalog-import-details">
            <summary>
              Список упражнений ({preview.totalCount})
            </summary>

            <ul className="catalog-import-list">
              {preview.items.map(item => (
                <li key={item.exerciseKey}>
                  <span>{item.name}</span>

                  <small
                    className={
                      `catalog-import-status status-${item.status.toLowerCase()}`
                    }
                  >
                    {STATUS_LABELS[item.status]}
                  </small>

                  {item.conflict && (
                    <small className="catalog-import-error">
                      {item.conflict}
                    </small>
                  )}
                </li>
              ))}
            </ul>
          </details>

          {preview.alreadyImported && (
            <p role="status">
              Этот пакет уже был импортирован.
            </p>
          )}

          {preview.errors.map(message => (
            <p
              key={message}
              className="catalog-import-error"
              role="alert"
            >
              {message}
            </p>
          ))}

          {!preview.alreadyImported && (
            <p className="catalog-import-hint">
              Существующие описания, фотографии,
              персональные заметки и настройки
              не будут перезаписаны.
            </p>
          )}

          <button
            type="button"
            className="catalog-import-button primary"
            disabled={
              busy ||
              preview.alreadyImported ||
              preview.conflictCount > 0 ||
              preview.errors.length > 0
            }
            onClick={() => {
              void confirmImport();
            }}
          >
            {phase === 'IMPORTING'
              ? 'Импортируем…'
              : 'Импортировать упражнения'}
          </button>

          {phase === 'IMPORTING' && (
            <p role="status">
              Сохранение упражнений и фотографий.
              Не закрывай приложение.
            </p>
          )}

          <button
            type="button"
            className="catalog-import-button"
            disabled={busy}
            onClick={cancelSelection}
          >
            {preview.alreadyImported
              ? 'Закрыть'
              : 'Отмена'}
          </button>
        </>
      )}

      {error && (
        <p
          className="catalog-import-error"
          role="alert"
        >
          {error}
        </p>
      )}

      {result && (
        <div
          className="catalog-import-result"
          role="status"
        >
          <CheckCircle2 size={26} aria-hidden="true" />

          <strong>
            {result.alreadyImported
              ? 'Пакет уже импортирован'
              : 'Импорт завершён'}
          </strong>

          {!result.alreadyImported && (
            <>
              <span>
                Добавлено упражнений: {
                  result.createdExerciseCount
                }
              </span>

              <span>
                Связано с существующими: {
                  result.linkedExerciseCount
                }
              </span>

              {result.deferredAlternativeCount > 0 && (
                <span>
                  Отложено связей с альтернативами: {
                    result.deferredAlternativeCount
                  }
                </span>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
