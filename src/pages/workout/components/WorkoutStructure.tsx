import type { WorkoutStatus } from '../../../entities/workout-types';
import { useState } from 'react';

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
  WorkoutExerciseCard,
} from './WorkoutExerciseCard';

import StandaloneStretchingBlock from
  './StandaloneStretchingBlock';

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
  const [expandedId, setExpandedId] =
    useState<UUID | null>(
      () => {
        const firstId =
          blocks.find(
            item => item.exercises.length > 0,
          )?.exercises[0]?.exercise.id ?? null;

        try {
          const saved = sessionStorage.getItem(storageKey);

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

  function toggleExercise(id: UUID) {
    const next = expandedId === id ? null : id;

    setExpandedId(next);

    try {
      sessionStorage.setItem(storageKey, next ?? '');
    } catch {
      // Training remains available without sessionStorage.
    }
  }

  return (
    <div className="workout-structure">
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
              onToggle={() =>
                toggleExercise(exercise.exercise.id)
              }
            />
          ))}
        </section>
      ))}
    </div>
  );
}
