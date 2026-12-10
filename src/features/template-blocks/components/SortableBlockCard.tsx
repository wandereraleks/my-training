
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Pencil,
  Trash2,
  Plus,
} from 'lucide-react';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import type {
  TemplateBlockInput,
} from '../../../entities/workout-template/inputs';

import type { TemplateBlockDraft } from '../types';

import {
  BLOCK_TYPE_LABELS,
  isRoundBlock,
} from '../block.config';

import BlockSettings from './BlockSettings';

interface Props {
  draft: TemplateBlockDraft;
  index: number;
  totalCount: number;
  disabled?: boolean;
  isExpanded: boolean;
  exerciseNames: Record<string, string>;
  onToggleSettings: () => void;
  onChange: (block: TemplateBlockInput) => void;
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
  exerciseNames,
  onToggleSettings,
  onChange,
  onMoveUp,
  onMoveDown,
  onRemove,
}: Props) {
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

  const setCount = block.exercises.reduce(
    (total, exercise) =>
      total + exercise.sets.length,
    0,
  );

  const displayName =
    block.name.trim() ||
    BLOCK_TYPE_LABELS[block.blockType];

  function handleRemove() {
    const confirmed = window.confirm(
      `Удалить блок «${displayName}»?\n\n` +
      `Упражнений: ${block.exercises.length}\n` +
      `Подходов: ${setCount}\n\n` +
      'Изменения вступят в силу после сохранения шаблона.',
    );

    if (confirmed) {
      onRemove();
    }
  }

  return (
    <article
      ref={setNodeRef}
      className={
        `sortable-block-card${isDragging ? ' is-dragging' : ''}`
      }
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.85 : 1,
        position: 'relative',
        zIndex: isDragging ? 10 : undefined,
      }}
    >
      <div className="block-card-header">
        <button
          ref={setActivatorNodeRef}
          type="button"
          className="block-drag-handle"
          disabled={disabled}
          {...attributes}
          {...listeners}
          aria-label={`Переместить блок ${displayName}`}
        >
          <GripVertical size={22} />
        </button>

        <div className="block-card-title">
          <strong>
            {index + 1}. {displayName}
          </strong>

          <small>
            {BLOCK_TYPE_LABELS[block.blockType]}
            {isRoundBlock(block.blockType) &&
              ` · Раундов: ${block.rounds}`}
          </small>
        </div>

        <button
          type="button"
          className="template-icon-button"
          aria-label="Настройки блока"
          aria-expanded={isExpanded}
          disabled={disabled}
          onClick={onToggleSettings}
        >
          <Pencil size={18} />
        </button>
      </div>

      <div className="block-card-summary">
        <span>
          Упражнений: {block.exercises.length}
        </span>

        <span>
          Подходов: {setCount}
        </span>
      </div>

      {isExpanded && (
        <BlockSettings
          block={block}
          onChange={onChange}
          onClose={onToggleSettings}
        />
      )}

      <div className="block-card-exercises">
        {block.exercises.length === 0 ? (
          <small className="block-empty-exercises">
            В блоке пока нет упражнений
          </small>
        ) : (
          block.exercises.map((exercise, exerciseIndex) => (
            <div
              key={
                exercise.sourceTemplateExerciseId ??
                exerciseIndex
              }
              className="block-exercise-preview"
            >
              <span>
                {exerciseIndex + 1}.{' '}
                {exerciseNames[
                  exercise.sourceTemplateExerciseId ?? ''
                ] ?? 'Упражнение'}
              </span>

              <small>
                Подходов: {exercise.sets.length}
              </small>
            </div>
          ))
        )}

        <button
          type="button"
          className="template-secondary-button"
          disabled
        >
          <Plus size={18} />
          Добавить упражнение
        </button>
      </div>

      <div className="block-card-actions">
        <button
          type="button"
          className="template-icon-button"
          aria-label="Переместить блок вверх"
          disabled={disabled || index === 0}
          onClick={onMoveUp}
        >
          <ArrowUp size={18} />
        </button>

        <button
          type="button"
          className="template-icon-button"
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
          className="template-icon-button block-remove-button"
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
