
import { useState } from 'react';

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
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';

import {
  Dumbbell,
  Plus,
} from 'lucide-react';

import type {
  UUID,
} from '../../../entities/base';

import type {
  TemplateExerciseInput,
} from '../../../entities/workout-template/inputs';

import type {
  BlockType,
} from '../../../entities/workout-template/types';

import type {
  TemplateExerciseDetails,
} from '../../../entities/workout-template/read-models';

import type {
  TemplateExerciseDraft,
  ExercisePickerState,
} from '../types';

import type {
  TemplateExerciseLibraryItem,
} from '../library.types';

import {
  canAddExercise,
  getExerciseLimit,
} from '../exercise.config';

import {
  addExerciseDraft,
  moveExerciseDraft,
  removeExerciseDraft,
  replaceExerciseDraft,
  normalizeExerciseDrafts,
} from '../exercise.utils';

import SortableExerciseCard from
  './SortableExerciseCard';

import TemplateExercisePicker from
  './TemplateExercisePicker';

interface ExerciseConstructorProps {
  drafts: TemplateExerciseDraft[];
  blockType: BlockType;
  rounds: number;
  libraryItems: TemplateExerciseLibraryItem[];
  libraryItemsById: Map<
    UUID,
    TemplateExerciseLibraryItem
  >;
  savedExercisesById: Map<
    UUID,
    TemplateExerciseDetails
  >;
  isLoading?: boolean;
  error?: string | null;
  disabled?: boolean;
  onChange: (
    drafts: TemplateExerciseDraft[],
    exercises: TemplateExerciseInput[],
  ) => void;
}

export default function ExerciseConstructor({
  drafts,
  blockType,
  rounds,
  libraryItems,
  libraryItemsById,
  savedExercisesById,
  isLoading = false,
  error = null,
  disabled = false,
  onChange,
}: ExerciseConstructorProps) {
  const [expandedId, setExpandedId] =
    useState<string | null>(null);

  const [picker, setPicker] =
    useState<ExercisePickerState | null>(null);

  const [actionError, setActionError] =
    useState<string | null>(null);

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

  const exerciseLimit =
    getExerciseLimit(blockType);

  const addAllowed = canAddExercise(
    blockType,
    drafts.length,
  );

  const setCount = drafts.reduce(
    (total, draft) =>
      total + draft.exercise.sets.length,
    0,
  );

  const replacementTarget =
    picker?.mode === 'REPLACE'
      ? drafts.find(
          draft =>
            draft.draftId ===
            picker.targetDraftId,
        )
      : undefined;

  function commitDrafts(
    nextDrafts: TemplateExerciseDraft[],
  ) {
    onChange(
      nextDrafts,
      normalizeExerciseDrafts(nextDrafts),
    );

    setActionError(null);
  }

  function handleError(error: unknown) {
    setActionError(
      error instanceof Error
        ? error.message
        : 'Не удалось изменить упражнение',
    );
  }

  function openAddPicker() {
    if (
      disabled ||
      !addAllowed ||
      isLoading ||
      error
    ) {
      return;
    }

    setActionError(null);

    setPicker({
      mode: 'ADD',
      targetDraftId: null,
    });
  }

  function openReplacePicker(
    draftId: string,
  ) {
    if (
      disabled ||
      isLoading ||
      error
    ) {
      return;
    }

    setActionError(null);

    setPicker({
      mode: 'REPLACE',
      targetDraftId: draftId,
    });
  }

  function handleSelect(
    item: TemplateExerciseLibraryItem,
  ) {
    if (disabled || !picker) {
      return;
    }

    try {
      if (picker.mode === 'ADD') {
        const nextDrafts = addExerciseDraft(
          drafts,
          blockType,
          item.exercise,
          item.setups,
        );

        commitDrafts(nextDrafts);

        setExpandedId(
          nextDrafts.at(-1)?.draftId ?? null,
        );

        setPicker(null);
        return;
      }

      if (!replacementTarget) {
        throw new Error(
          'Заменяемое упражнение не найдено',
        );
      }

      if (
        replacementTarget.exercise.exerciseId ===
        item.exercise.id
      ) {
        setPicker(null);
        return;
      }

      const oldExercise =
        replacementTarget.exercise;

      const savedExercise =
        oldExercise.sourceTemplateExerciseId
          ? savedExercisesById.get(
              oldExercise.sourceTemplateExerciseId,
            )
          : undefined;

      const oldName =
        savedExercise?.exercise
          .exerciseSnapshot.name ??
        libraryItemsById.get(
          oldExercise.exerciseId,
        )?.exercise.name ??
        'Упражнение';

      const hasSettings =
        oldExercise.sets.length > 0 ||
        oldExercise.setupId !== null ||
        oldExercise.restOverrideSec !== null ||
        oldExercise.notes.trim() !== '';

      if (hasSettings) {
        const confirmed = window.confirm(
          `Заменить «${oldName}» на ` +
          `«${item.exercise.name}»?\n\n` +
          `Подходов будет удалено: ` +
          `${oldExercise.sets.length}.\n` +
          'Индивидуальные настройки и ' +
          'комментарий будут сброшены.',
        );

        if (!confirmed) {
          return;
        }
      }

      const targetIndex = drafts.findIndex(
        draft =>
          draft.draftId ===
          replacementTarget.draftId,
      );

      const nextDrafts = replaceExerciseDraft(
        drafts,
        replacementTarget.draftId,
        item.exercise,
        item.setups,
      );

      commitDrafts(nextDrafts);

      setExpandedId(
        nextDrafts[targetIndex]?.draftId ??
        null,
      );

      setPicker(null);
    } catch (error) {
      handleError(error);
    }
  }

  function handleUpdate(
    draftId: string,
    nextExercise: TemplateExerciseInput,
  ) {
    if (disabled) {
      return;
    }

    try {
      const current = drafts.find(
        draft => draft.draftId === draftId,
      );

      if (!current) {
        throw new Error(
          'Упражнение не найдено',
        );
      }

      if (
        nextExercise.exerciseId !==
        current.exercise.exerciseId
      ) {
        throw new Error(
          'Для смены упражнения используйте замену',
        );
      }

      if (
        nextExercise.sourceTemplateExerciseId !==
        current.exercise.sourceTemplateExerciseId
      ) {
        throw new Error(
          'Нельзя изменить связь с предыдущей версией',
        );
      }

      const rest =
        nextExercise.restOverrideSec;

      if (
        rest !== null &&
        (
          !Number.isSafeInteger(rest) ||
          rest < 0
        )
      ) {
        throw new Error(
          'Некорректное время отдыха',
        );
      }

      if (
        nextExercise.setupId !== null &&
        nextExercise.setupId !==
          current.exercise.setupId
      ) {
        const libraryItem =
          libraryItemsById.get(
            nextExercise.exerciseId,
          );

        const validSetup =
          libraryItem?.setups.some(
            setup =>
              setup.id ===
                nextExercise.setupId &&
              setup.exerciseId ===
                nextExercise.exerciseId &&
              !setup.isArchived,
          );

        if (!validSetup) {
          throw new Error(
            'Настройка тренажёра недоступна',
          );
        }
      }

      const nextDrafts = drafts.map(
        draft =>
          draft.draftId === draftId
            ? {
                ...draft,
                exercise: nextExercise,
              }
            : draft,
      );

      commitDrafts(nextDrafts);
    } catch (error) {
      handleError(error);
    }
  }

  function handleRemove(
    draftId: string,
  ) {
    if (disabled) {
      return;
    }

    commitDrafts(
      removeExerciseDraft(
        drafts,
        draftId,
      ),
    );

    if (expandedId === draftId) {
      setExpandedId(null);
    }

    if (
      picker?.targetDraftId === draftId
    ) {
      setPicker(null);
    }
  }

  function handleMove(
    fromIndex: number,
    toIndex: number,
  ) {
    if (disabled) {
      return;
    }

    const nextDrafts = moveExerciseDraft(
      drafts,
      fromIndex,
      toIndex,
    );

    if (nextDrafts !== drafts) {
      commitDrafts(nextDrafts);
    }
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
    <section
      className="template-exercise-constructor"
    >
      <div
        className="template-exercise-section-heading"
      >
        <strong>Упражнения</strong>

        <span
          className="template-exercise-meta"
        >
          {drafts.length}
          {exerciseLimit !== null
            ? `/${exerciseLimit}`
            : ''}
          {' · '}
          Подходов: {setCount}
        </span>
      </div>

      {drafts.length === 0 && (
        <div
          className="template-exercise-empty"
        >
          <Dumbbell
            size={24}
            aria-hidden="true"
          />

          <span>
            В блоке пока нет упражнений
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
          <div
            className="template-exercise-list"
          >
            {drafts.map((draft, index) => {
              const input = draft.exercise;

              const saved =
                input.sourceTemplateExerciseId
                  ? savedExercisesById.get(
                      input.sourceTemplateExerciseId,
                    )
                  : undefined;

              const savedExercise =
                saved?.exercise.exerciseId ===
                input.exerciseId
                  ? saved.exercise
                  : undefined;

              const exerciseSnapshot =
                input.refreshExerciseSnapshot
                  ? undefined
                  : savedExercise?.exerciseSnapshot;

              const setupSnapshot =
                savedExercise &&
                savedExercise.setupId ===
                  input.setupId &&
                !input.refreshSetupSnapshot
                  ? savedExercise.setupSnapshot
                  : undefined;

              return (
                <SortableExerciseCard
                  key={draft.draftId}
                  draft={draft}
                  blockType={blockType}
                  rounds={rounds}
                  index={index}
                  totalCount={drafts.length}
                  libraryItem={
                    libraryItemsById.get(
                      input.exerciseId,
                    )
                  }
                  savedExerciseSnapshot={
                    exerciseSnapshot
                  }
                  savedSetupSnapshot={
                    setupSnapshot
                  }
                  isExpanded={
                    expandedId === draft.draftId
                  }
                  disabled={
                    disabled || picker !== null
                  }
                  onToggleSettings={() =>
                    setExpandedId(current =>
                      current === draft.draftId
                        ? null
                        : draft.draftId,
                    )
                  }
                  onChange={nextExercise =>
                    handleUpdate(
                      draft.draftId,
                      nextExercise,
                    )
                  }
                  onMoveUp={() =>
                    handleMove(index, index - 1)
                  }
                  onMoveDown={() =>
                    handleMove(index, index + 1)
                  }
                  onReplace={() =>
                    openReplacePicker(
                      draft.draftId,
                    )
                  }
                  onRemove={() =>
                    handleRemove(draft.draftId)
                  }
                />
              );
            })}
          </div>
        </SortableContext>
      </DndContext>

      {actionError && (
        <div
          className="template-editor-error"
          role="alert"
        >
          {actionError}
        </div>
      )}

      {picker ? (
        <TemplateExercisePicker
          key={
            picker.mode +
            ':' +
            (picker.targetDraftId ?? 'new')
          }
          items={libraryItems}
          blockType={blockType}
          replacingExerciseId={
            replacementTarget?.exercise.exerciseId
          }
          isLoading={isLoading}
          error={error}
          disabled={disabled}
          onSelect={handleSelect}
          onCancel={() => {
            setPicker(null);
            setActionError(null);
          }}
        />
      ) : (
        <>
          <button
            type="button"
            className="template-secondary-button template-add-exercise-button"
            disabled={
              disabled ||
              !addAllowed ||
              isLoading ||
              !!error
            }
            onClick={openAddPicker}
          >
            <Plus size={18} />
            Добавить упражнение
          </button>

          {!addAllowed && (
            <span
              className="template-editor-hint"
            >
              Достигнуто максимальное
              количество упражнений в блоке.
            </span>
          )}

          {isLoading && (
            <span
              className="template-editor-hint"
            >
              Загрузка библиотеки упражнений…
            </span>
          )}

          {error && (
            <div
              className="template-editor-error"
              role="alert"
            >
              {error}
            </div>
          )}
        </>
      )}
    </section>
  );
}
