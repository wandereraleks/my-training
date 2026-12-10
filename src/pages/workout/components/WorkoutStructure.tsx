import type {
  WorkoutStatus,
} from '../../../entities/workout-types';

import { useEffect, useRef, useState } from 'react';

import type {
  UUID,
} from '../../../entities/base';

import type {
  WorkoutBlockDetails,
} from '../../../entities/workout/read-models';

import {
  BLOCK_TYPE_LABELS,
  isRoundBlock,
} from '../../../features/template-blocks/block.config';

import {
  workoutSaveRegistry,
} from '../../../features/workout-actual-sets/workout-save-registry';

import {
  WorkoutExerciseCard,
} from './WorkoutExerciseCard';

import StandaloneStretchingBlock from
  './StandaloneStretchingBlock';

import {
  canAutoCollapse,
  getExerciseStatuses,
  findNextExerciseId,
} from '../auto-collapse';

interface Props {
  workoutId: UUID;
  blocks: WorkoutBlockDetails[];
  workoutStatus: WorkoutStatus;
}

export function WorkoutStructure({
  workoutId,
  blocks,
  workoutStatus,
}: Props) {
  const storageKey =
    `my-training:expanded-exercise:${workoutId}`;

  const switchingRef = useRef(false);

  const [isSwitching, setIsSwitching] =
    useState(false);

  const [switchError, setSwitchError] =
    useState('');

  const [expandedId, setExpandedId] =
    useState<UUID | null>(
      () => {
        const firstId =
          blocks.find(
            item => item.exercises.length > 0,
          )?.exercises[0]?.exercise.id ?? null;

        try {
          const saved =
            sessionStorage.getItem(storageKey);

          if (saved === '') {
            return null;
          }

          if (
            saved &&
            blocks.some(block =>
              block.exercises.some(
                item => item.exercise.id === saved,
              ),
            )
          ) {
            return saved;
          }
        } catch {
          // Interface state is optional.
        }

        return firstId;
      },
    );

  const previousStatusesRef = useRef(
    getExerciseStatuses(blocks),
  );

  useEffect(() => {
    const previous = previousStatusesRef.current;
    const current = getExerciseStatuses(blocks);

    previousStatusesRef.current = current;

    if (
      workoutStatus !== 'IN_PROGRESS' ||
      expandedId === null ||
      switchingRef.current
    ) {
      return;
    }

    const previousStatus = previous.get(expandedId);
    const currentStatus = current.get(expandedId);

    if (
      previousStatus === undefined ||
      currentStatus === undefined ||
      previousStatus === currentStatus ||
      !canAutoCollapse(currentStatus)
    ) {
      return;
    }

    const completedExerciseId = expandedId;

    async function autoAdvance() {
      switchingRef.current = true;
      setIsSwitching(true);
      setSwitchError('');

      try {
        await workoutSaveRegistry.flushExercise(
          completedExerciseId,
        );

        const next = findNextExerciseId(
          blocks,
          completedExerciseId,
        );

        setExpandedId(next);

        try {
          sessionStorage.setItem(
            storageKey,
            next ?? '',
          );
        } catch {
          // Interface state is optional.
        }
      } catch (error) {
        setSwitchError(
          error instanceof Error
            ? error.message
            : 'Не удалось сохранить упражнение.',
        );
      } finally {
        switchingRef.current = false;
        setIsSwitching(false);
      }
    }

    void autoAdvance();
  }, [
    blocks,
    expandedId,
    workoutStatus,
    storageKey,
  ]);

  async function toggleExercise(
    id: UUID,
  ): Promise<void> {
    if (switchingRef.current) {
      return;
    }

    switchingRef.current = true;
    setIsSwitching(true);
    setSwitchError('');

    const next =
      expandedId === id ? null : id;

    try {
      if (expandedId !== null) {
        await workoutSaveRegistry.flushExercise(
          expandedId,
        );
      }

      setExpandedId(next);

      try {
        sessionStorage.setItem(
          storageKey,
          next ?? '',
        );
      } catch {
        // Interface state is optional.
      }
    } catch (error) {
      setSwitchError(
        error instanceof Error
          ? error.message
          : 'Не удалось сохранить упражнение.',
      );
    } finally {
      switchingRef.current = false;
      setIsSwitching(false);
    }
  }

  return (
    <div className="workout-structure">
      {isSwitching && (
        <p
          className="workout-muted"
          role="status"
        >
          Сохранение упражнения…
        </p>
      )}

      {switchError && (
        <p
          className="actual-set-error"
          role="alert"
        >
          {switchError}
        </p>
      )}

      {blocks.map((item, blockIndex) => (
        <section
          key={item.block.id}
          className="workout-block"
        >
          <header className="workout-block-heading">
            <h2>
              {blockIndex + 1}. {item.block.name}
            </h2>

            <span className="workout-muted">
              {BLOCK_TYPE_LABELS[item.block.blockType]}
              {isRoundBlock(item.block.blockType)
                ? ` · Раундов: ${item.block.rounds}`
                : ''}
            </span>
          </header>

          {item.block.blockType === 'STRETCHING' &&
            item.exercises.length === 0 && (
              <StandaloneStretchingBlock
                block={item.block}
                workoutStatus={workoutStatus}
              />
            )}

          {item.exercises.map((exercise, index) => (
            <WorkoutExerciseCard
              key={exercise.exercise.id}
              item={exercise}
              index={index}
              blockType={item.block.blockType}
              rounds={item.block.rounds}
              block={item.block}
              workoutStatus={workoutStatus}
              isExpanded={
                expandedId === exercise.exercise.id
              }
              isSwitching={isSwitching}
              onToggle={() => {
                void toggleExercise(
                  exercise.exercise.id,
                );
              }}
            />
          ))}
        </section>
      ))}
    </div>
  );
}
