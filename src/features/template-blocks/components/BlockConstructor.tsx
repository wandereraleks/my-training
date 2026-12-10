
import {
  useMemo,
  useState,
} from 'react';

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';

import type {
  DragEndEvent,
} from '@dnd-kit/core';

import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';

import {
  Layers,
  Plus,
} from 'lucide-react';

import type {
  UUID,
} from '../../../entities/base';

import type {
  BlockType,
} from '../../../entities/workout-template/types';

import type {
  WorkoutTemplateDetails,
  TemplateExerciseDetails,
} from '../../../entities/workout-template/read-models';

import {
  useTemplateExerciseLibrary,
} from '../../template-exercises/hooks/useTemplateExerciseLibrary';

import type {
  TemplateBlockDraft,
} from '../types';

import {
  createBlock,
  createBlockDraft,
} from '../block.utils';

import BlockTypePicker from './BlockTypePicker';
import SortableBlockCard from './SortableBlockCard';

import '../template-blocks.css';
import '../../template-exercises/template-exercises.css';

interface BlockConstructorProps {
  drafts: TemplateBlockDraft[];
  initialDetails?: WorkoutTemplateDetails;

  onChange: (
    drafts: TemplateBlockDraft[],
  ) => void;

  disabled?: boolean;
}

export default function BlockConstructor({
  drafts,
  initialDetails,
  onChange,
  disabled = false,
}: BlockConstructorProps) {
  const [showTypePicker, setShowTypePicker] =
    useState(false);

  const [expandedId, setExpandedId] =
    useState<string | null>(null);

  const library =
    useTemplateExerciseLibrary();

  const savedExercisesById = useMemo(() => {
    const result = new Map<
      UUID,
      TemplateExerciseDetails
    >();

    for (
      const block of initialDetails?.blocks ?? []
    ) {
      for (
        const exercise of block.exercises
      ) {
        result.set(
          exercise.exercise.id,
          exercise,
        );
      }
    }

    return result;
  }, [initialDetails]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),

    useSensor(KeyboardSensor, {
      coordinateGetter:
        sortableKeyboardCoordinates,
    }),
  );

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

  function handleAdd(
    blockType: BlockType,
  ) {
    if (disabled) {
      return;
    }

    const draft = createBlockDraft(
      createBlock(blockType),
    );

    onChange([
      ...drafts,
      draft,
    ]);

    setExpandedId(draft.draftId);
    setShowTypePicker(false);
  }

  function handleUpdate(
    nextDraft: TemplateBlockDraft,
  ) {
    if (disabled) {
      return;
    }

    onChange(
      drafts.map(draft =>
        draft.draftId === nextDraft.draftId
          ? nextDraft
          : draft,
      ),
    );
  }

  function handleRemove(
    draftId: string,
  ) {
    if (disabled) {
      return;
    }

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
      arrayMove(
        drafts,
        fromIndex,
        toIndex,
      ),
    );
  }

  function handleDragEnd(
    event: DragEndEvent,
  ) {
    const { active, over } = event;

    if (
      disabled ||
      !over ||
      active.id === over.id
    ) {
      return;
    }

    const fromIndex = drafts.findIndex(
      draft =>
        draft.draftId === active.id,
    );

    const toIndex = drafts.findIndex(
      draft =>
        draft.draftId === over.id,
    );

    handleMove(fromIndex, toIndex);
  }

  return (
    <section className="template-editor-section block-constructor">
      <div className="template-section-heading">
        <h2>Структура тренировки</h2>
      </div>

      <div className="block-constructor-summary">
        Блоков: {drafts.length}
        {' · '}
        Упражнений: {exerciseCount}
        {' · '}
        Подходов: {setCount}
      </div>

      {drafts.length === 0 && (
        <div className="block-constructor-empty">
          <Layers
            size={28}
            aria-hidden="true"
          />

          <strong>
            В шаблоне пока нет блоков
          </strong>

          <span>
            Добавьте первый блок тренировки
          </span>
        </div>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={drafts.map(
            draft => draft.draftId,
          )}
          strategy={
            verticalListSortingStrategy
          }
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
                libraryItems={library.items}
                libraryItemsById={
                  library.itemsById
                }
                savedExercisesById={
                  savedExercisesById
                }
                isLibraryLoading={
                  library.isLoading
                }
                libraryError={library.error}
                onToggleSettings={() =>
                  setExpandedId(current =>
                    current === draft.draftId
                      ? null
                      : draft.draftId,
                  )
                }
                onChange={handleUpdate}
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

      {showTypePicker ? (
        <BlockTypePicker
          onSelect={handleAdd}
          onCancel={() =>
            setShowTypePicker(false)
          }
        />
      ) : (
        <button
          type="button"
          className="template-secondary-button block-add-button"
          disabled={disabled}
          onClick={() =>
            setShowTypePicker(true)
          }
        >
          <Plus size={20} />
          Добавить блок
        </button>
      )}
    </section>
  );
}
