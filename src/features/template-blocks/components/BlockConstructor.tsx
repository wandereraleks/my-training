
import { useState } from 'react';

import { Plus, Layers } from 'lucide-react';

import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';

import type { DragEndEvent } from '@dnd-kit/core';

import {
  SortableContext,
  arrayMove,
  verticalListSortingStrategy,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';

import type {
  BlockType,
} from '../../../entities/workout-template/types';

import type {
  TemplateBlockInput,
} from '../../../entities/workout-template/inputs';

import type {
  WorkoutTemplateDetails,
} from '../../../entities/workout-template/read-models';

import type { TemplateBlockDraft } from '../types';

import {
  createBlock,
  createBlockDraft,
} from '../block.utils';

import BlockTypePicker from './BlockTypePicker';
import SortableBlockCard from './SortableBlockCard';

import '../template-blocks.css';

interface Props {
  drafts: TemplateBlockDraft[];
  initialDetails?: WorkoutTemplateDetails;
  onChange: (drafts: TemplateBlockDraft[]) => void;
  disabled?: boolean;
}

export default function BlockConstructor({
  drafts,
  initialDetails,
  onChange,
  disabled = false,
}: Props) {
  const [showTypePicker, setShowTypePicker] =
    useState(false);

  const [expandedId, setExpandedId] =
    useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),

    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const exerciseNames: Record<string, string> = {};

  for (const block of initialDetails?.blocks ?? []) {
    for (const item of block.exercises) {
      exerciseNames[item.exercise.id] =
        item.exercise.exerciseSnapshot.name;
    }
  }

  const exerciseCount = drafts.reduce(
    (total, draft) =>
      total + draft.block.exercises.length,
    0,
  );

  const setCount = drafts.reduce(
    (total, draft) =>
      total +
      draft.block.exercises.reduce(
        (blockTotal, exercise) =>
          blockTotal + exercise.sets.length,
        0,
      ),
    0,
  );

  function handleAdd(type: BlockType) {
    if (disabled) return;

    const draft = createBlockDraft(createBlock(type));

    onChange([...drafts, draft]);
    setExpandedId(draft.draftId);
    setShowTypePicker(false);
  }

  function handleUpdate(
    draftId: string,
    block: TemplateBlockInput,
  ) {
    if (disabled) return;

    onChange(
      drafts.map(draft =>
        draft.draftId === draftId
          ? { ...draft, block }
          : draft,
      ),
    );
  }

  function handleRemove(draftId: string) {
    if (disabled) return;

    onChange(
      drafts.filter(
        draft => draft.draftId !== draftId,
      ),
    );

    if (expandedId === draftId) {
      setExpandedId(null);
    }
  }

  function handleMove(
    fromIndex: number,
    toIndex: number,
  ) {
    if (
      disabled ||
      fromIndex < 0 ||
      fromIndex >= drafts.length ||
      toIndex < 0 ||
      toIndex >= drafts.length ||
      fromIndex === toIndex
    ) {
      return;
    }

    onChange(
      arrayMove(drafts, fromIndex, toIndex),
    );
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    if (
      disabled ||
      !over ||
      active.id === over.id
    ) {
      return;
    }

    const fromIndex = drafts.findIndex(
      draft => draft.draftId === active.id,
    );

    const toIndex = drafts.findIndex(
      draft => draft.draftId === over.id,
    );

    handleMove(fromIndex, toIndex);
  }

  return (
    <section className="template-editor-section block-constructor">
      <div className="block-constructor-heading">
        <h2>Структура тренировки</h2>

        <small>
          Блоков: {drafts.length}
          {' · '}
          Упражнений: {exerciseCount}
          {' · '}
          Подходов: {setCount}
        </small>
      </div>

      {drafts.length === 0 && (
        <div className="block-constructor-empty">
          <Layers size={32} />
          <strong>Пока нет блоков</strong>

          <small>
            Добавь первый блок тренировки.
          </small>
        </div>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={drafts.map(draft => draft.draftId)}
          strategy={verticalListSortingStrategy}
        >
          <div className="block-constructor-list">
            {drafts.map((draft, index) => (
              <SortableBlockCard
                key={draft.draftId}
                draft={draft}
                index={index}
                totalCount={drafts.length}
                disabled={disabled}
                isExpanded={
                  expandedId === draft.draftId
                }
                exerciseNames={exerciseNames}
                onToggleSettings={() =>
                  setExpandedId(previous =>
                    previous === draft.draftId
                      ? null
                      : draft.draftId,
                  )
                }
                onChange={block =>
                  handleUpdate(draft.draftId, block)
                }
                onMoveUp={() =>
                  handleMove(index, index - 1)
                }
                onMoveDown={() =>
                  handleMove(index, index + 1)
                }
                onRemove={() =>
                  handleRemove(draft.draftId)
                }
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {showTypePicker && !disabled ? (
        <BlockTypePicker
          onSelect={handleAdd}
          onCancel={() => setShowTypePicker(false)}
        />
      ) : (
        <button
          type="button"
          className="template-secondary-button block-add-button"
          disabled={disabled}
          onClick={() => setShowTypePicker(true)}
        >
          <Plus size={20} />
          Добавить блок
        </button>
      )}
    </section>
  );
}
