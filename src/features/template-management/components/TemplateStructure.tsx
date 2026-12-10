
import { Layers } from 'lucide-react';

import type {
  TemplateBlockInput,
} from '../../../entities/workout-template/inputs';

import type {
  WorkoutTemplateDetails,
} from '../../../entities/workout-template/read-models';

import {
  BLOCK_TYPE_LABELS,
  isRoundBlock,
} from '../../template-blocks/block.config';

interface Props {
  blocks: TemplateBlockInput[];
  details?: WorkoutTemplateDetails;
}

export default function TemplateStructure({
  blocks,
  details,
}: Props) {
  const exerciseNames: Record<string, string> = {};

  for (const block of details?.blocks ?? []) {
    for (const item of block.exercises) {
      exerciseNames[item.exercise.id] =
        item.exercise.exerciseSnapshot.name;
    }
  }

  return (
    <section className="template-editor-section">
      <div className="template-section-heading">
        <h2>Структура тренировки</h2>
        <span>{blocks.length} бл.</span>
      </div>

      {blocks.length === 0 ? (
        <div className="template-structure-empty">
          <Layers size={32} />
          <strong>Пока нет блоков</strong>
          <p>Структура тренировки ещё не заполнена.</p>
        </div>
      ) : (
        <div className="template-structure-list">
          {blocks.map((block, index) => {
            const setCount = block.exercises.reduce(
              (count, exercise) =>
                count + exercise.sets.length,
              0,
            );

            return (
              <div
                className="template-structure-block"
                key={index}
              >
                <strong>
                  {index + 1}.{' '}
                  {block.name ||
                    BLOCK_TYPE_LABELS[block.blockType]}
                </strong>

                <span className="template-item-meta">
                  {BLOCK_TYPE_LABELS[block.blockType]}
                  {' · '}
                  {block.exercises.length} упр.
                  {' · '}
                  {setCount} подх.
                </span>

                {isRoundBlock(block.blockType) && (
                  <span className="template-item-meta">
                    Раундов: {block.rounds}
                  </span>
                )}

                {block.restBetweenExercisesSec !== null && (
                  <span className="template-item-meta">
                    Отдых между упражнениями:{' '}
                    {block.restBetweenExercisesSec} сек.
                  </span>
                )}

                {isRoundBlock(block.blockType) &&
                  block.restBetweenRoundsSec !== null && (
                    <span className="template-item-meta">
                      Отдых между раундами:{' '}
                      {block.restBetweenRoundsSec} сек.
                    </span>
                  )}

                {block.restAfterBlockSec !== null && (
                  <span className="template-item-meta">
                    Отдых после блока:{' '}
                    {block.restAfterBlockSec} сек.
                  </span>
                )}

                {block.exercises.map(
                  (exercise, exerciseIndex) => (
                    <div
                      className="template-structure-exercise"
                      key={
                        exercise.sourceTemplateExerciseId ??
                        exerciseIndex
                      }
                    >
                      <span>
                        {exerciseIndex + 1}.{' '}
                        {exerciseNames[
                          exercise.sourceTemplateExerciseId ?? ''
                        ] ?? 'Упражнение'}
                      </span>

                      <span className="template-item-meta">
                        {exercise.sets.length} подх.
                      </span>
                    </div>
                  ),
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
