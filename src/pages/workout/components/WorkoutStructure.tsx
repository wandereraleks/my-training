import {
  isWorkoutFinishLocked,
} from '../../../features/workout-actual-sets/workout-finish-lock';

import { useLayoutEffect } from 'react';

import {
  getLinkedPlannedSets,
} from '../../../entities/workout/linked-planned-sets';

import {
  useWorkoutExerciseManagement,
} from '../../../features/workout-exercise-management/hooks/useWorkoutExerciseManagement';

import {
  useTemplateExerciseLibrary,
} from '../../../features/template-exercises/hooks/useTemplateExerciseLibrary';

import type {
  ExerciseManagementAction,
  ExerciseManagementActions,
} from '../../../features/workout-exercise-management/types';

import WorkoutExercisePicker from
  '../../../features/workout-exercise-management/components/WorkoutExercisePicker';

import ExerciseActionDialog from
  '../../../features/workout-exercise-management/components/ExerciseActionDialog';

import AddExerciseButton from
  '../../../features/workout-exercise-management/components/AddExerciseButton';

import WorkoutManagementDialog from
  '../../../features/workout-exercise-management/components/WorkoutManagementDialog';

import '../../../features/workout-exercise-management/workout-exercise-management.css';

import { useEffect, useRef, useState } from 'react';
import type { WorkoutStatus } from '../../../entities/workout-types';
import type { UUID } from '../../../entities/base';
import type { WorkoutBlockDetails, WorkoutExerciseDetails } from '../../../entities/workout/read-models';
import { BLOCK_TYPE_LABELS, isRoundBlock } from '../../../features/template-blocks/block.config';
import { workoutSaveRegistry } from '../../../features/workout-actual-sets/workout-save-registry';
import { actualSetOperationQueue } from '../../../features/workout-actual-sets/operation-queue';
import { calculateBlockProgress, calculateRoundProgress } from '../../../entities/workout/block-progress';
import { WorkoutExerciseCard } from './WorkoutExerciseCard';
import StandaloneStretchingBlock from './StandaloneStretchingBlock';
import RoundBlock from './RoundBlock';
import { canAutoCollapse, canAutoExpand } from '../auto-collapse';
import { usesRoundExecution, hasUnassignedSets, getRoundExercise, getInitialRound, findNextRound, hasPendingSets, isExerciseVisible } from '../round-execution';

interface Props {
  workoutId: UUID;
  blocks: WorkoutBlockDetails[];
  workoutStatus: WorkoutStatus;
  finishLocked?: boolean;
  registerFinishGuard?: (
    guard: (() => boolean) | null,
  ) => void;
}

type RoundSelection = Record<string, number>;

function isRoundMode(item: WorkoutBlockDetails): boolean {
  return usesRoundExecution(item) && !hasUnassignedSets(item);
}

function getSelectedRound(item: WorkoutBlockDetails, selection: RoundSelection): number {
  const round = selection[item.block.id];
  return Number.isInteger(round) && round >= 1 && round <= item.block.rounds ? round : getInitialRound(item);
}

function isProcessed(item: WorkoutExerciseDetails, roundMode: boolean): boolean {
  if (!roundMode) return canAutoCollapse(item.exercise.status);
  if (item.exercise.status === 'EXCLUDED' || item.exercise.status === 'REPLACED') return true;
  return item.actualSets.length > 0 && !hasPendingSets(item);
}

function getVisibleExercises(item: WorkoutBlockDetails, selection: RoundSelection): WorkoutExerciseDetails[] {
  if (!isRoundMode(item)) return item.exercises;
  const round = getSelectedRound(item, selection);
  return item.exercises.map(exercise => getRoundExercise(exercise, round)).filter(exercise => exercise.plannedSets.length > 0 || exercise.actualSets.length > 0);
}

function getProcessedStates(blocks: WorkoutBlockDetails[], selection: RoundSelection): Map<string, boolean> {
  const result = new Map<string, boolean>();
  for (const block of blocks) {
    const roundMode = isRoundMode(block);
    const round = roundMode ? getSelectedRound(block, selection) : 'all';
    for (const item of getVisibleExercises(block, selection)) {
      result.set(`${item.exercise.id}:${round}`, isProcessed(item, roundMode));
    }
  }
  return result;
}

export function WorkoutStructure({
  workoutId,
  blocks,
  workoutStatus,
  finishLocked = false,
  registerFinishGuard,
}: Props) {
  const storageKey = `my-training:expanded-exercise:${workoutId}`;
  const roundsStorageKey = `my-training:selected-rounds:${workoutId}`;
  const switchingRef = useRef(false);

  const managementRef = useRef(false);

  const management = useWorkoutExerciseManagement();
  const library = useTemplateExerciseLibrary();

  const [managementAction, setManagementAction] =
    useState<ExerciseManagementAction | null>(null);

  const [isManaging, setIsManaging] = useState(false);

  const [managementError, setManagementError] =
    useState('');

  const managementBlocked =
    isManaging || management.isBusy ||
    managementAction !== null;
  const [isSwitching, setIsSwitching] = useState(false);
  const [switchError, setSwitchError] = useState('');

  useLayoutEffect(() => {
    registerFinishGuard?.(() =>
      !switchingRef.current &&
      !managementRef.current &&
      !management.isBusy &&
      managementAction === null
    );

    return () => {
      registerFinishGuard?.(null);
    };
  }, [
    registerFinishGuard,
    management.isBusy,
    managementAction,
  ]);


  const [selectedRounds, setSelectedRounds] = useState<RoundSelection>(() => {
    let saved: RoundSelection = {};
    try {
      const raw = sessionStorage.getItem(roundsStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) saved = parsed;
      }
    } catch { /* Interface state is optional. */ }

    const result: RoundSelection = {};
    for (const item of blocks) {
      if (isRoundMode(item)) result[item.block.id] = getSelectedRound(item, saved);
    }
    return result;
  });

  const [expandedId, setExpandedId] = useState<UUID | null>(() => {
    const visible = blocks
      .flatMap(item => getVisibleExercises(item, selectedRounds))
      .filter(exercise =>
        isExerciseVisible(exercise, workoutStatus)
      );
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved === '') return null;
      if (saved && visible.some(item => item.exercise.id === saved)) return saved;
    } catch { /* Interface state is optional. */ }
    return visible.find(hasPendingSets)?.exercise.id ?? visible[0]?.exercise.id ?? null;
  });

  const previousStatesRef = useRef(getProcessedStates(blocks, selectedRounds));
  const latestRef = useRef({ blocks, selectedRounds, expandedId, workoutStatus });

  useEffect(() => {
    latestRef.current = { blocks, selectedRounds, expandedId, workoutStatus };
  }, [blocks, selectedRounds, expandedId, workoutStatus]);

  function saveExpanded(id: UUID | null) {
    setExpandedId(id);
    try {
      sessionStorage.setItem(storageKey, id ?? '');
    } catch { /* Interface state is optional. */ }
  }

  function saveRounds(selection: RoundSelection) {
    setSelectedRounds(selection);
    try {
      sessionStorage.setItem(roundsStorageKey, JSON.stringify(selection));
    } catch { /* Interface state is optional. */ }
  }

  async function switchSafely(action: () => void): Promise<void> {
    if (
      isWorkoutFinishLocked() ||
      switchingRef.current ||
      managementRef.current
    ) return;
    switchingRef.current = true;
    setIsSwitching(true);
    setSwitchError('');

    try {
      const current = latestRef.current.expandedId;
      if (current !== null) {
        await workoutSaveRegistry.flushExercise(current);
        await actualSetOperationQueue.drain(current);
      }
      action();
    } catch (error) {
      setSwitchError(error instanceof Error ? error.message : 'Не удалось сохранить изменения.');
    } finally {
      switchingRef.current = false;
      setIsSwitching(false);
    }
  }


  async function runManagement<T>(
    operation: () => Promise<T>,
  ): Promise<T> {
    if (
      isWorkoutFinishLocked() ||
      switchingRef.current ||
      managementRef.current ||
      latestRef.current.workoutStatus !== 'IN_PROGRESS'
    ) {
      throw new Error(
        'Изменение тренировки сейчас недоступно.',
      );
    }

    managementRef.current = true;
    setIsManaging(true);
    setManagementError('');

    try {
      await workoutSaveRegistry.flushAll();

      for (const block of latestRef.current.blocks) {
        for (const item of block.exercises) {
          await actualSetOperationQueue.drain(
            item.exercise.id,
          );

          for (const set of item.actualSets) {
            await actualSetOperationQueue.drain(set.id);
          }
        }
      }

      await workoutSaveRegistry.flushAll();

      return await operation();
    } catch (error) {
      setManagementError(
        error instanceof Error
          ? error.message
          : 'Не удалось изменить тренировку.',
      );
      throw error;
    } finally {
      managementRef.current = false;
      setIsManaging(false);
    }
  }

  function openManagement(
    action: ExerciseManagementAction,
  ) {
    if (
      isWorkoutFinishLocked() ||
      switchingRef.current ||
      managementRef.current ||
      managementAction !== null ||
      latestRef.current.workoutStatus !== 'IN_PROGRESS'
    ) return;

    management.clearError();
    setManagementError('');
    setManagementAction(action);
  }

  function closeManagement() {
    if (managementRef.current) return;

    setManagementAction(null);
    setManagementError('');
    management.clearError();
  }

  async function confirmSelection(
    exerciseId: UUID,
    setupId: UUID | null,
  ) {
    const action = managementAction;

    if (
      !action ||
      (action.type !== 'ADD' &&
        action.type !== 'REPLACE')
    ) return;

    await runManagement(async () => {
      const created = action.type === 'ADD'
        ? await management.addExercise({
            workoutBlockId: action.blockId,
            exerciseId,
            setupId,
            roundNumber: action.roundNumber,
          })
        : await management.replaceExercise({
            workoutExerciseId: action.exerciseId,
            replacementExerciseId: exerciseId,
            setupId,
          });

      saveExpanded(created.id);
      setManagementAction(null);
    });
  }

  async function confirmRemoval() {
    const action = managementAction;

    if (
      !action ||
      (action.type !== 'EXCLUDE' &&
        action.type !== 'REMOVE')
    ) return;

    try {
      await runManagement(async () => {
        if (action.type === 'EXCLUDE') {
          await management.excludeExercise(
            action.exerciseId,
          );
        } else {
          await management.removeExercise(
            action.exerciseId,
          );
        }

        if (
          latestRef.current.expandedId ===
          action.exerciseId
        ) {
          saveExpanded(null);
        }

        setManagementAction(null);
      });
    } catch {
      // The error is displayed by the confirmation dialog.
    }
  }

  function getActiveExercises(
    item: WorkoutBlockDetails,
  ) {
    return item.exercises.filter(
      entry =>
        entry.exercise.status !== 'EXCLUDED' &&
        entry.exercise.status !== 'REPLACED',
    );
  }

  async function moveExercise(
    blockId: UUID,
    exerciseId: UUID,
    direction: -1 | 1,
  ) {
    try {
      await runManagement(async () => {
        const item = latestRef.current.blocks.find(
          entry => entry.block.id === blockId,
        );

        if (!item) {
          throw new Error('Блок не найден.');
        }

        const active = getActiveExercises(item);
        const index = active.findIndex(
          entry => entry.exercise.id === exerciseId,
        );

        const target = active[index + direction];

        if (index < 0 || !target) return;

        const ids = item.exercises.map(
          entry => entry.exercise.id,
        );

        const from = ids.indexOf(exerciseId);
        const to = ids.indexOf(target.exercise.id);

        [ids[from], ids[to]] = [ids[to], ids[from]];

        await management.reorderExercises({
          workoutBlockId: blockId,
          workoutExerciseIds: ids,
        });
      });
    } catch {
      // The error is displayed above the workout structure.
    }
  }

  function getManagementActions(
    item: WorkoutBlockDetails,
    exerciseId: UUID,
  ): ExerciseManagementActions | undefined {
    if (workoutStatus !== 'IN_PROGRESS') {
      return undefined;
    }

    const active = getActiveExercises(item);

    const index = active.findIndex(
      entry => entry.exercise.id === exerciseId,
    );

    if (index < 0) return undefined;

    const blockId = item.block.id;

    return {
      canMoveUp: index > 0,
      canMoveDown: index < active.length - 1,

      onReplace: () => openManagement({
        type: 'REPLACE',
        blockId,
        exerciseId,
      }),

      onExclude: () => openManagement({
        type: 'EXCLUDE',
        blockId,
        exerciseId,
      }),

      onRemove: () => openManagement({
        type: 'REMOVE',
        blockId,
        exerciseId,
      }),

      onMoveUp: () =>
        void moveExercise(blockId, exerciseId, -1),

      onMoveDown: () =>
        void moveExercise(blockId, exerciseId, 1),
    };
  }

  function toggleExercise(id: UUID) {
    void switchSafely(() => saveExpanded(latestRef.current.expandedId === id ? null : id));
  }

  function selectRound(blockId: UUID, round: number) {
    void switchSafely(() => {
      const latest = latestRef.current;
      const item = latest.blocks.find(entry => entry.block.id === blockId);
      if (!item || round < 1 || round > item.block.rounds) return;

      const selection = { ...latest.selectedRounds, [blockId]: round };
      const exercises = getVisibleExercises(item, selection)
        .filter(exercise =>
          isExerciseVisible(exercise, latest.workoutStatus)
        );
      const next = exercises.find(hasPendingSets) ?? exercises[0];

      saveRounds(selection);
      saveExpanded(next?.exercise.id ?? null);
    });
  }

  useEffect(() => {
    const current = getProcessedStates(blocks, selectedRounds);
    const previous = previousStatesRef.current;

    if (
      isWorkoutFinishLocked() ||
      switchingRef.current ||
      managementRef.current
    ) return;
    previousStatesRef.current = current;

    if (
      managementBlocked ||
      workoutStatus !== 'IN_PROGRESS' ||
      expandedId === null
    ) return;

    const blockIndex = blocks.findIndex(item =>
      item.exercises.some(exercise => exercise.exercise.id === expandedId)
    );

    if (blockIndex === -1) return;

    const item = blocks[blockIndex];
    const round = isRoundMode(item) ? getSelectedRound(item, selectedRounds) : 'all';
    const key = `${expandedId}:${round}`;

    if (previous.get(key) !== false || current.get(key) !== true) return;

    const completedId = expandedId;

    void switchSafely(() => {
      const latest = latestRef.current;

      if (latest.workoutStatus !== 'IN_PROGRESS' || latest.expandedId !== completedId) return;

      const latestIndex = latest.blocks.findIndex(entry =>
        entry.exercises.some(exercise => exercise.exercise.id === completedId)
      );

      if (latestIndex === -1) return;

      const activeBlock = latest.blocks[latestIndex];

      const latestRound = isRoundMode(activeBlock)
        ? getSelectedRound(activeBlock, latest.selectedRounds)
        : 'all';

      if (latestRound !== round) return;

      const selection = { ...latest.selectedRounds };
      const activeRoundMode = isRoundMode(activeBlock);
      const visible = getVisibleExercises(activeBlock, selection);
      const currentIndex = visible.findIndex(exercise => exercise.exercise.id === completedId);

      if (currentIndex === -1 || !isProcessed(visible[currentIndex], activeRoundMode)) return;

      const nextExercise = visible.slice(currentIndex + 1).find(exercise =>
        activeRoundMode ? hasPendingSets(exercise) : canAutoExpand(exercise.exercise.status)
      );

      if (nextExercise) {
        saveExpanded(nextExercise.exercise.id);
        return;
      }

      if (activeRoundMode) {
        const activeRound = getSelectedRound(activeBlock, selection);
        const progress = calculateRoundProgress(activeBlock, activeRound);

        if (!progress.isProcessed) {
          saveExpanded(visible.find(hasPendingSets)?.exercise.id ?? null);
          return;
        }

        const nextRound = findNextRound(activeBlock, activeRound);
        const earlierRound = Array.from(
          { length: activeRound - 1 },
          (_, index) => index + 1
        ).find(number =>
          activeBlock.exercises.some(exercise =>
            hasPendingSets(getRoundExercise(exercise, number))
          )
        );

        const targetRound = nextRound ?? earlierRound;

        if (targetRound !== undefined && targetRound !== null) {
          selection[activeBlock.block.id] = targetRound;
          const next = getVisibleExercises(activeBlock, selection).find(hasPendingSets);
          saveRounds(selection);
          saveExpanded(next?.exercise.id ?? null);
          return;
        }
      }

      for (const nextBlock of latest.blocks.slice(latestIndex + 1)) {
        if (isRoundMode(nextBlock)) {
          selection[nextBlock.block.id] = getInitialRound(nextBlock);
        }

        const next = getVisibleExercises(nextBlock, selection).find(exercise =>
          isRoundMode(nextBlock)
            ? hasPendingSets(exercise)
            : canAutoExpand(exercise.exercise.status)
        );

        if (next) {
          saveRounds(selection);
          saveExpanded(next.exercise.id);
          return;
        }

        if (
          nextBlock.block.blockType === 'STRETCHING' &&
          nextBlock.exercises.length === 0 &&
          !calculateBlockProgress(nextBlock).isProcessed
        ) {
          saveExpanded(null);
          return;
        }
      }

      saveExpanded(null);
    });
  });

  return (
    <div
      className="workout-structure"
      inert={finishLocked}
    >
      {isManaging && (
        <p className="workout-muted" role="status">
          Сохранение изменений тренировки…
        </p>
      )}

      {managementError && !managementAction && (
        <p className="actual-set-error" role="alert">
          {managementError}
        </p>
      )}

      {isSwitching && (
        <p className="workout-muted" role="status">
          Сохранение изменений…
        </p>
      )}

      {switchError && (
        <p className="actual-set-error" role="alert">
          {switchError}
        </p>
      )}

      {blocks.map((item, blockIndex) => {
        const progress = calculateBlockProgress(item);
        const roundMode = isRoundMode(item);

        const action = managementAction?.blockId === item.block.id
          ? managementAction
          : null;

        const source = action && action.type !== 'ADD'
          ? item.exercises.find(
              entry => entry.exercise.id === action.exerciseId,
            )?.exercise
          : undefined;

        const isStandaloneStretching =
          item.block.blockType === 'STRETCHING' &&
          item.block.status !== null;

        return (
          <section key={item.block.id} className="workout-block">
            <header className="workout-block-heading">
              <h2>{blockIndex + 1}. {item.block.name}</h2>

              <span className="workout-muted">
                {BLOCK_TYPE_LABELS[item.block.blockType]}
                {isRoundBlock(item.block.blockType)
                  ? ` · Раундов: ${item.block.rounds}`
                  : ''}
              </span>
            </header>

            <div className="workout-block-progress">
              <div className="round-execution-summary-heading">
                <span className="workout-muted">
                  Выполнено {progress.completedPlannedItemCount} из {progress.plannedItemCount}
                </span>
                <strong>{progress.completionPercent}%</strong>
              </div>

              <progress
                value={progress.completionPercent}
                max={100}
                aria-label="Прогресс блока"
              />
            </div>

            {usesRoundExecution(item) && !roundMode && (
              <p className="actual-set-error">
                Есть подходы без корректного номера раунда.
                Показаны все подходы блока.
              </p>
            )}

            {item.block.blockType === 'STRETCHING' &&
              item.exercises.length === 0 && (
                <StandaloneStretchingBlock
                  block={item.block}
                  workoutStatus={workoutStatus}
                  disabled={
                    managementBlocked ||
                    isSwitching ||
                    finishLocked
                  }
                />
              )}

            {roundMode ? (
              <RoundBlock
                item={item}
                workoutStatus={workoutStatus}
                roundNumber={getSelectedRound(item, selectedRounds)}
                expandedId={expandedId}
                isSwitching={isSwitching || managementBlocked || finishLocked}
                getManagementActions={exerciseId =>
                  getManagementActions(item, exerciseId)
                }
                onSelectRound={round => selectRound(item.block.id, round)}
                onToggleExercise={toggleExercise}
              />
            ) : (
              item.exercises
                .filter(exercise =>
                  isExerciseVisible(exercise, workoutStatus)
                )
                .map((exercise, index) => (
                <WorkoutExerciseCard
                  key={exercise.exercise.id}
                  item={exercise}
                  linkedPlannedSets={
                    getLinkedPlannedSets(
                      exercise,
                      item.exercises,
                    )
                  }
                  index={index}
                  blockType={item.block.blockType}
                  rounds={item.block.rounds}
                  block={item.block}
                  workoutStatus={workoutStatus}
                  isExpanded={expandedId === exercise.exercise.id}
                  isSwitching={isSwitching || managementBlocked || finishLocked}
                  managementActions={
                    getManagementActions(
                      item,
                      exercise.exercise.id,
                    )
                  }
                  onToggle={() => toggleExercise(exercise.exercise.id)}
                />
              ))
            )}

            {workoutStatus === 'IN_PROGRESS' &&
              !isStandaloneStretching &&
              !action && (
                <AddExerciseButton
                  disabled={isSwitching || managementBlocked || finishLocked}
                  onClick={() => openManagement({
                    type: 'ADD',
                    blockId: item.block.id,
                    roundNumber: roundMode
                      ? getSelectedRound(item, selectedRounds)
                      : isRoundBlock(item.block.blockType)
                        ? 1
                        : null,
                  })}
                />
              )}

            {action && (
              <WorkoutManagementDialog
                title={
                  action.type === 'ADD'
                    ? 'Добавление упражнения'
                    : action.type === 'REPLACE'
                      ? 'Замена упражнения'
                      : action.type === 'EXCLUDE'
                        ? 'Исключение упражнения'
                        : 'Удаление упражнения'
                }
                disabled={isManaging || management.isBusy}
                onCancel={closeManagement}
              >
                {action &&
                  (action.type === 'ADD' ||
                    (action.type === 'REPLACE' && source)) && (
                    <WorkoutExercisePicker
                      key={action.type === 'ADD'
                        ? `add:${item.block.id}`
                        : `replace:${source?.id}`}
                      items={library.items}
                      blockType={item.block.blockType}
                      source={source}
                      isLoading={library.isLoading}
                      error={library.error}
                      disabled={isManaging || management.isBusy}
                      onConfirm={confirmSelection}
                      onCancel={closeManagement}
                    />
                  )}

                {action && source &&
                  (action.type === 'EXCLUDE' ||
                    action.type === 'REMOVE') && (
                    <ExerciseActionDialog
                      exerciseName={source.exerciseSnapshot.name}
                      action={action.type}
                      disabled={isManaging || management.isBusy}
                      error={managementError}
                      onConfirm={() => void confirmRemoval()}
                      onCancel={closeManagement}
                    />
                  )}

                {action && action.type !== 'ADD' && !source && (
                  <button
                    type="button"
                    className="workout-management-secondary"
                    onClick={closeManagement}
                  >
                    Закрыть: упражнение недоступно
                  </button>
                )}
              </WorkoutManagementDialog>
            )}
          </section>
        );
      })}
    </div>
  );
}
