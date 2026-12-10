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

interface Props {
  workoutId: UUID;
  blocks: WorkoutBlockDetails[];
}

export function WorkoutStructure({
  workoutId,
  blocks,
}: Props) {
  const storageKey =
    `my-training:expanded-exercise:${workoutId}`;
  const [expandedId, setExpandedId] =
    useState<UUID | null>(
      () => {
        const firstId =
          blocks[0]?.exercises[0]?.exercise.id ?? null;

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

          {item.exercises.map((exercise, index) => (
            <WorkoutExerciseCard
              key={exercise.exercise.id}
              item={exercise}
              index={index}
              blockType={item.block.blockType}
              rounds={item.block.rounds}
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
