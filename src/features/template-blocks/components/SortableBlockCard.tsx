
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Pencil,
  Trash2,
} from 'lucide-react';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import type {
  UUID,
} from '../../../entities/base';

import type {
  TemplateBlockInput,
} from '../../../entities/workout-template/inputs';

import type {
  TemplateExerciseDetails,
} from '../../../entities/workout-template/read-models';

import type {
  TemplateExerciseLibraryItem,
} from '../../template-exercises/library.types';

import type {
  TemplateExerciseDraft,
} from '../../template-exercises/types';

import ExerciseConstructor from
  '../../template-exercises/components/ExerciseConstructor';

import type {
  TemplateBlockDraft,
} from '../types';

import {
  BLOCK_TYPE_LABELS,
  isRoundBlock,
} from '../block.config';

import BlockSettings from './BlockSettings';

interface SortableBlockCardProps {
  draft: TemplateBlockDraft;
  index: number;
  totalCount: number;
  disabled?: boolean;
  isExpanded: boolean;

  libraryItems: TemplateExerciseLibraryItem[];

  libraryItemsById: Map<
    UUID,
    TemplateExerciseLibraryItem
  >;

  savedExercisesById: Map<
    UUID,
    TemplateExerciseDetails
  >;

  isLibraryLoading: boolean;
  libraryError: string | null;

  onToggleSettings: () => void;

  onChange: (
    draft: TemplateBlockDraft,
  ) => void;

  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
}

export default function SortableBlockCard({
  draft,
  index,
  totalCount,
  disabled = false,
  isExpanded,
  libraryItems,
  libraryItemsById,
  savedExercisesById,
  isLibraryLoading,
  libraryError,
  onToggleSettings,
  onChange,
  onMoveUp,
  onMoveDown,
  onRemove,
}: SortableBlockCardProps) {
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

  const block = draft.block;

  const isStandaloneStretching =
    block.blockType === 'STRETCHING' &&
    block.exercises.length === 0;

  const exerciseCount =
    block.exercises.length;

  const setCount = block.exercises.reduce(
    (total, exercise) =>
      total + exercise.sets.length,
    0,
  );

  const exerciseDrafts: TemplateExerciseDraft[] =
    block.exercises.map(
      (exercise, exerciseIndex) => ({
        draftId:
          draft.exerciseDraftIds?.[
            exerciseIndex
          ] ??
          exercise.sourceTemplateExerciseId ??
          `${draft.draftId}:exercise:${exerciseIndex}`,

        exercise,
      }),
    );

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.85 : 1,
    zIndex: isDragging ? 10 : undefined,
  };

  function handleBlockChange(
    nextBlock: TemplateBlockInput,
  ) {
    if (disabled) {
      return;
    }

    onChange({
      ...draft,
      block: nextBlock,
      exerciseDraftIds: exerciseDrafts.map(
        item => item.draftId,
      ),
    });
  }

  function handleExercisesChange(
    nextDrafts: TemplateExerciseDraft[],
  ) {
    if (disabled) {
      return;
    }

    onChange({
      ...draft,

      exerciseDraftIds: nextDrafts.map(
        item => item.draftId,
      ),

      block: {
        ...block,

        exercises: nextDrafts.map(
          item => item.exercise,
        ),
      },
    });
  }

  function handleRemove() {
    if (disabled) {
      return;
    }

    const name =
      block.name.trim() ||
      BLOCK_TYPE_LABELS[block.blockType];

    const confirmed = window.confirm(
      `Удалить блок «${name}»?\n\n` +
      `Упражнений: ${exerciseCount}.\n` +
      `Подходов: ${setCount}.\n\n` +
      'Предыдущие версии шаблона ' +
      'останутся неизменными.',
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
        'sortable-block-card' +
        (isDragging ? ' is-dragging' : '')
      }
    >
      <div className="block-card-header">
        <button
          ref={setActivatorNodeRef}
          type="button"
          className="block-drag-handle"
          aria-label="Переместить блок"
          disabled={disabled}
          {...attributes}
          {...listeners}
        >
          <GripVertical size={22} />
        </button>

        <div className="block-card-heading">
          <strong>
            {index + 1}.{' '}
            {block.name.trim() ||
              BLOCK_TYPE_LABELS[block.blockType]}
          </strong>

          <span className="block-card-meta">
            {BLOCK_TYPE_LABELS[block.blockType]}

            {isRoundBlock(block.blockType) &&
              ` · Раундов: ${block.rounds}`}
          </span>
        </div>

        <button
          type="button"
          className="template-editor-icon-button"
          aria-label="Настройки блока"
          aria-expanded={isExpanded}
          disabled={disabled}
          onClick={onToggleSettings}
        >
          <Pencil size={18} />
        </button>
      </div>

      <div className="block-card-summary">
        {isStandaloneStretching ? (
          'Самостоятельный блок'
        ) : (
          <>
            Упражнений: {exerciseCount}
            {' · '}
            Подходов: {setCount}
          </>
        )}
      </div>

      {isExpanded && (
        <BlockSettings
          block={block}
          onChange={handleBlockChange}
          onClose={onToggleSettings}
        />
      )}

      {isStandaloneStretching ? (
        <p className="template-editor-hint">
          Выполняется целиком, без отдельных
          упражнений и подходов.
        </p>
      ) : (
        <ExerciseConstructor
          drafts={exerciseDrafts}
          blockType={block.blockType}
            rounds={block.rounds}
          libraryItems={libraryItems}
          libraryItemsById={libraryItemsById}
          savedExercisesById={savedExercisesById}
          isLoading={isLibraryLoading}
          error={libraryError}
          disabled={disabled}
          onChange={handleExercisesChange}
        />
      )}

      <div className="block-card-actions">
        <button
          type="button"
          className="template-editor-icon-button"
          aria-label="Переместить блок вверх"
          disabled={disabled || index === 0}
          onClick={onMoveUp}
        >
          <ArrowUp size={18} />
        </button>

        <button
          type="button"
          className="template-editor-icon-button"
          aria-label="Переместить блок вниз"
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
          className="template-editor-icon-button block-delete-button"
          aria-label="Удалить блок"
          disabled={disabled}
          onClick={handleRemove}
        >
          <Trash2 size={18} />
        </button>
      </div>
    </article>
  );
}
