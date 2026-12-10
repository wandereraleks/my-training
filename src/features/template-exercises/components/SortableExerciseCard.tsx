
import {
  useEffect,
  useState,
} from 'react';

import {
  ArrowDown,
  ArrowUp,
  Dumbbell,
  GripVertical,
  Pencil,
  Repeat,
  Trash2,
} from 'lucide-react';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import {
  useUser,
} from '../../../app/providers/useUser';

import {
  mediaFileRepository,
} from '../../../db/repositories/media-file.repository';

import type {
  UUID,
} from '../../../entities/base';

import type {
  TemplateExerciseInput,
} from '../../../entities/workout-template/inputs';

import type {
  ExerciseSnapshot,
  SetupSnapshot,
} from '../../../entities/workout-template/snapshots';

import type {
  TemplateExerciseDraft,
} from '../types';

import type {
  TemplateExerciseLibraryItem,
} from '../library.types';

import TemplateExerciseSettings from
  './TemplateExerciseSettings';

import type {
  BlockType,
} from '../../../entities/workout-template/types';

import {
  resolveSetContext,
} from '../../template-sets/set-context';

import ExerciseSetEditor from
  '../../template-sets/components/ExerciseSetEditor';

interface SortableExerciseCardProps {
  blockType: BlockType;
  rounds: number;
  draft: TemplateExerciseDraft;
  index: number;
  totalCount: number;
  libraryItem?: TemplateExerciseLibraryItem;
  savedExerciseSnapshot?: ExerciseSnapshot;
  savedSetupSnapshot?: SetupSnapshot | null;
  isExpanded: boolean;
  disabled?: boolean;
  onToggleSettings: () => void;
  onChange: (
    exercise: TemplateExerciseInput,
  ) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onReplace: () => void;
  onRemove: () => void;
}

function ExerciseCover({
  fileId,
  name,
}: {
  fileId: UUID | null;
  name: string;
}) {
  const { currentUser } = useUser();

  const [image, setImage] = useState<{
    fileId: UUID;
    userId: UUID;
    url: string;
  } | null>(null);

  useEffect(() => {
    if (!fileId) {
      return;
    }

    let cancelled = false;
    let objectUrl: string | null = null;

    async function loadImage() {
      if (!fileId) {
        return;
      }

      try {
        const file =
          await mediaFileRepository.getById(
            currentUser.id,
            fileId,
          );

        if (!file || cancelled) {
          return;
        }

        objectUrl = URL.createObjectURL(
          file.blob,
        );

        setImage({
          fileId,
          userId: currentUser.id,
          url: objectUrl,
        });
      } catch {
        // Отсутствие фотографии не должно
        // блокировать работу редактора.
      }
    }

    void loadImage();

    return () => {
      cancelled = true;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [fileId, currentUser.id]);

  const imageUrl =
    image?.fileId === fileId &&
    image.userId === currentUser.id
      ? image.url
      : null;

  return (
    <div className="template-exercise-cover">
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={name}
          loading="lazy"
        />
      ) : (
        <Dumbbell
          size={22}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

export default function SortableExerciseCard({
  draft,
  blockType,
  rounds,
  index,
  totalCount,
  libraryItem,
  savedExerciseSnapshot,
  savedSetupSnapshot,
  isExpanded,
  disabled = false,
  onToggleSettings,
  onChange,
  onMoveUp,
  onMoveDown,
  onReplace,
  onRemove,
}: SortableExerciseCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: draft.draftId,
    disabled,
  });

  const exercise = draft.exercise;

  const setContext = resolveSetContext({
    exercise,
    blockType,
    rounds,
    libraryItem,
    savedExerciseSnapshot,
    savedSetupSnapshot,
  });

  const name =
    savedExerciseSnapshot?.name ??
    libraryItem?.exercise.name ??
    'Упражнение недоступно';

  const isArchived =
    libraryItem?.exercise.isArchived ?? false;

  const isMissing = !libraryItem;

  const selectedSetup =
    libraryItem?.setups.find(
      setup => setup.id === exercise.setupId,
    );

  const setupName =
    exercise.setupId === null
      ? null
      : savedSetupSnapshot?.name ??
        selectedSetup?.name ??
        'Сохранённая настройка';

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.85 : 1,
    zIndex: isDragging ? 20 : undefined,
  };

  function handleRemove() {
    if (disabled) {
      return;
    }

    const confirmed = window.confirm(
      `Удалить упражнение «${name}» из блока?\n` +
      `Подходов: ${exercise.sets.length}.\n\n` +
      'Упражнение в библиотеке не будет удалено.',
    );

    if (confirmed) {
      onRemove();
    }
  }

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={
        'sortable-exercise-card' +
        (isDragging ? ' is-dragging' : '')
      }
    >
      <div className="template-exercise-header">
        <button
          ref={setActivatorNodeRef}
          type="button"
          className="template-exercise-drag-handle"
          aria-label={`Переместить ${name}`}
          disabled={disabled}
          {...attributes}
          {...listeners}
        >
          <GripVertical size={20} />
        </button>

        <ExerciseCover
          fileId={
            libraryItem?.coverFileId ?? null
          }
          name={name}
        />

        <div className="template-exercise-heading">
          <strong>
            {index + 1}. {name}
          </strong>

          <span className="template-exercise-meta">
            {exercise.sets.length > 0
              ? `Подходов: ${exercise.sets.length}`
              : 'Подходы не настроены'}
          </span>

          {isArchived && (
            <span className="template-archive-badge">
              В архиве
            </span>
          )}

          {isMissing && (
            <span className="template-archive-badge">
              Нет в библиотеке
            </span>
          )}
        </div>

        <button
          type="button"
          className="template-editor-icon-button"
          aria-label={
            `Настройки упражнения ${name}`
          }
          aria-expanded={isExpanded}
          disabled={disabled}
          onClick={onToggleSettings}
        >
          <Pencil size={18} />
        </button>
      </div>

      <div className="template-exercise-summary">
        <span>
          Отдых:{' '}
          {exercise.restOverrideSec === null
            ? 'По общим правилам'
            : `${exercise.restOverrideSec} сек.`}
        </span>

        {setupName && (
          <span>
            Настройка: {setupName}
          </span>
        )}

        {exercise.notes.trim() && (
          <span className="template-exercise-notes">
            {exercise.notes}
          </span>
        )}
      </div>

      {isExpanded && (
        <TemplateExerciseSettings
          exercise={exercise}
          libraryItem={libraryItem}
          savedExerciseSnapshot={
            savedExerciseSnapshot
          }
          savedSetupSnapshot={
            savedSetupSnapshot
          }
          disabled={disabled}
          onChange={onChange}
          onClose={onToggleSettings}
        />
      )}

      {setContext ? (
        <ExerciseSetEditor
          sets={exercise.sets}
          context={setContext}
          disabled={disabled}
          onChange={sets =>
            onChange({
              ...exercise,
              sets,
            })
          }
        />
      ) : (
        <div
          className="template-editor-hint"
          role="status"
        >
          Параметры упражнения недоступны.
          Существующие подходы сохранены.
        </div>
      )}

      <div className="template-exercise-actions">
        <button
          type="button"
          className="template-editor-icon-button"
          aria-label="Переместить вверх"
          disabled={disabled || index === 0}
          onClick={onMoveUp}
        >
          <ArrowUp size={18} />
        </button>

        <button
          type="button"
          className="template-editor-icon-button"
          aria-label="Переместить вниз"
          disabled={
            disabled ||
            index === totalCount - 1
          }
          onClick={onMoveDown}
        >
          <ArrowDown size={18} />
        </button>

        <button
          type="button"
          className="template-secondary-button"
          disabled={disabled}
          onClick={onReplace}
        >
          <Repeat size={16} />
          Заменить
        </button>

        <button
          type="button"
          className={
            'template-editor-icon-button' +
            ' template-exercise-delete'
          }
          aria-label={`Удалить ${name}`}
          disabled={disabled}
          onClick={handleRemove}
        >
          <Trash2 size={18} />
        </button>
      </div>
    </article>
  );
}
