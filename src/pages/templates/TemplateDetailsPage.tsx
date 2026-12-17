import { useRef, useState } from 'react';

import { useTemplateNavigation } from './hooks/useTemplateNavigation';

import { useLiveQuery } from 'dexie-react-hooks';

import {
  useParams,
} from 'react-router-dom';

import {
  ArrowLeft,
  Pencil,
  AlertCircle,
  LoaderCircle,
  Archive,
  ArchiveRestore,
} from 'lucide-react';

import { useUser } from '../../app/providers/useUser';

import {
  templateService,
} from '../../features/template-management/template.service';

import {
  toTemplateInput,
} from '../../features/template-management/template.mapper';

import TemplateStructure from
  '../../features/template-management/components/TemplateStructure';

import {
  workoutTemplateRepository,
} from '../../db/repositories/workout-template.repository';

import { WORKOUT_TYPE_LABELS } from './types';

import './templates.css';
import './template-editor.css';

export default function TemplateDetailsPage() {
  const { currentUser } = useUser();
  const { templateId } = useParams<{ templateId: string }>();
  const { goToList, goToEdit } = useTemplateNavigation();

  const archiveBusyRef = useRef(false);

  const [isArchiveBusy, setIsArchiveBusy] =
    useState(false);

  const [archiveError, setArchiveError] =
    useState('');

  const result = useLiveQuery(
    async () => {
      try {
        if (!templateId) {
          throw new Error('Не указан шаблон');
        }

        const details = await templateService.getDetails(
          currentUser.id,
          templateId,
        );

        return {
          details,
          error: null,
        };
      } catch (error) {
        return {
          details: null,
          error:
            error instanceof Error
              ? error.message
              : 'Не удалось загрузить шаблон',
        };
      }
    },
    [currentUser.id, templateId],
  );

  function goBack() {
    goToList();
  }

  if (result === undefined) {
    return (
      <div className="template-empty-state" role="status">
        <LoaderCircle
          size={32}
          className="template-spinner"
        />
        <p>Загрузка шаблона...</p>
      </div>
    );
  }

  if (!result.details) {
    return (
      <div className="template-empty-state" role="alert">
        <AlertCircle size={32} />
        <strong>Не удалось открыть шаблон</strong>
        <p>{result.error}</p>

        <button
          type="button"
          className="template-secondary-button"
          onClick={goBack}
        >
          К шаблонам
        </button>
      </div>
    );
  }

  const details = result.details;
  const { template, version, blocks } = details;

  async function toggleArchive() {
    if (archiveBusyRef.current) return;

    const nextArchived = !template.isArchived;

    if (
      nextArchived &&
      !window.confirm(
        `Архивировать шаблон «${version.name}»? ` +
        'История тренировок будет сохранена.',
      )
    ) {
      return;
    }

    archiveBusyRef.current = true;
    setIsArchiveBusy(true);
    setArchiveError('');

    try {
      if (nextArchived) {
        await workoutTemplateRepository.archive(
          currentUser.id,
          template.id,
        );
      } else {
        await workoutTemplateRepository.restore(
          currentUser.id,
          template.id,
        );
      }
    } catch (error) {
      setArchiveError(
        error instanceof Error
          ? error.message
          : 'Не удалось изменить статус шаблона.',
      );
    } finally {
      archiveBusyRef.current = false;
      setIsArchiveBusy(false);
    }
  }

  const exerciseCount = blocks.reduce(
    (count, block) => count + block.exercises.length,
    0,
  );

  const setCount = blocks.reduce(
    (count, block) =>
      count +
      block.exercises.reduce(
        (sum, exercise) => sum + exercise.sets.length,
        0,
      ),
    0,
  );

  return (
    <div className="templates-page">
      <div className="template-editor-header">
        <button
          type="button"
          className="template-icon-button"
          aria-label="Назад"
          disabled={isArchiveBusy}
          onClick={goBack}
        >
          <ArrowLeft size={22} />
        </button>

        <h1>{version.name}</h1>

        {!template.isArchived && (
          <button
            type="button"
            className="template-icon-button"
            aria-label="Редактировать"
            disabled={isArchiveBusy}
            onClick={() =>
              goToEdit(template.id)
            }
          >
            <Pencil size={20} />
          </button>
        )}
      </div>

      {template.isArchived && (
        <div className="template-archive-notice">
          <Archive size={20} />
          <span>Шаблон находится в архиве</span>
        </div>
      )}

      <section className="template-editor-section">
        <div className="template-section-heading">
          <h2>
            {WORKOUT_TYPE_LABELS[version.workoutType]}
          </h2>

          <span>Версия {version.versionNumber}</span>
        </div>

        {version.description && (
          <p className="template-description">
            {version.description}
          </p>
        )}

        <div className="template-summary-stats">
          <div>
            <strong>{blocks.length}</strong>
            <span>Блоков</span>
          </div>

          <div>
            <strong>{exerciseCount}</strong>
            <span>Упражнений</span>
          </div>

          <div>
            <strong>{setCount}</strong>
            <span>Подходов</span>
          </div>
        </div>
      </section>

      <button
        type="button"
        className="template-secondary-button"
        disabled={isArchiveBusy}
        aria-busy={isArchiveBusy}
        onClick={() => void toggleArchive()}
      >
        {isArchiveBusy ? (
          <LoaderCircle
            size={18}
            className="template-spinner"
          />
        ) : template.isArchived ? (
          <ArchiveRestore size={18} />
        ) : (
          <Archive size={18} />
        )}

        {isArchiveBusy
          ? 'Сохранение…'
          : template.isArchived
            ? 'Восстановить из архива'
            : 'Архивировать шаблон'}
      </button>

      {archiveError && (
        <p role="alert" className="template-archive-error">
          {archiveError}
        </p>
      )}

      <TemplateStructure
        blocks={toTemplateInput(details).blocks}
        details={details}
      />

      {!template.isArchived && (
        <button
          type="button"
          className="template-primary-button"
          disabled={isArchiveBusy}
          onClick={() =>
            goToEdit(template.id)
          }
        >
          <Pencil size={18} />
          Редактировать шаблон
        </button>
      )}
    </div>
  );
}
