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
import { usesRoundExecution, hasUnassignedSets, getRoundExercise, getInitialRound, findNextRound, hasPendingSets } from '../round-execution';

interface Props {
  workoutId: UUID;
  blocks: WorkoutBlockDetails[];
  workoutStatus: WorkoutStatus;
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

export function WorkoutStructure({ workoutId, blocks, workoutStatus }: Props) {
  const storageKey = `my-training:expanded-exercise:${workoutId}`;
  const roundsStorageKey = `my-training:selected-rounds:${workoutId}`;
  const switchingRef = useRef(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [switchError, setSwitchError] = useState('');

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
    const visible = blocks.flatMap(item => getVisibleExercises(item, selectedRounds));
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
    if (switchingRef.current) return;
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

  function toggleExercise(id: UUID) {
    void switchSafely(() => saveExpanded(latestRef.current.expandedId === id ? null : id));
  }

  function selectRound(blockId: UUID, round: number) {
    void switchSafely(() => {
      const latest = latestRef.current;
      const item = latest.blocks.find(entry => entry.block.id === blockId);
      if (!item || round < 1 || round > item.block.rounds) return;

      const selection = { ...latest.selectedRounds, [blockId]: round };
      const exercises = getVisibleExercises(item, selection);
      const next = exercises.find(hasPendingSets) ?? exercises[0];

      saveRounds(selection);
      saveExpanded(next?.exercise.id ?? null);
    });
  }

  useEffect(() => {
    const current = getProcessedStates(blocks, selectedRounds);
    const previous = previousStatesRef.current;

    if (switchingRef.current) return;
    previousStatesRef.current = current;

    if (workoutStatus !== 'IN_PROGRESS' || expandedId === null) return;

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
    <div className="workout-structure">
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
                />
              )}

            {roundMode ? (
              <RoundBlock
                item={item}
                workoutStatus={workoutStatus}
                roundNumber={getSelectedRound(item, selectedRounds)}
                expandedId={expandedId}
                isSwitching={isSwitching}
                onSelectRound={round => selectRound(item.block.id, round)}
                onToggleExercise={toggleExercise}
              />
            ) : (
              item.exercises.map((exercise, index) => (
                <WorkoutExerciseCard
                  key={exercise.exercise.id}
                  item={exercise}
                  index={index}
                  blockType={item.block.blockType}
                  rounds={item.block.rounds}
                  block={item.block}
                  workoutStatus={workoutStatus}
                  isExpanded={expandedId === exercise.exercise.id}
                  isSwitching={isSwitching}
                  onToggle={() => toggleExercise(exercise.exercise.id)}
                />
              ))
            )}
          </section>
        );
      })}
    </div>
  );
}
