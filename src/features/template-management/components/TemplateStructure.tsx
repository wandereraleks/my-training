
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

import PlannedSetSummary from
  '../../template-sets/components/PlannedSetSummary';

interface Props {
  blocks: TemplateBlockInput[];
  details?: WorkoutTemplateDetails;
}

export default function TemplateStructure({
  blocks,
  details,
}: Props) {
  const savedExercises = new Map(
    (details?.blocks ?? [])
      .flatMap(block => block.exercises)
      .map(item => [
        item.exercise.id,
        item.exercise,
      ]),
  );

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
            const isStandaloneStretching =
              block.blockType === 'STRETCHING' &&
              block.exercises.length === 0;

            if (isStandaloneStretching) {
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
                    Самостоятельный блок
                  </span>

                  <span className="template-item-meta">
                    Выполняется целиком, без отдельных
                    упражнений и подходов.
                  </span>
                </div>
              );
            }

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
                  (exercise, exerciseIndex) => {
                    const saved = savedExercises.get(
                      exercise.sourceTemplateExerciseId ?? '',
                    );

                    return (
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

                      {saved?.setupSnapshot && (
                        <span className="template-item-meta">
                          Настройка: {saved.setupSnapshot.name}
                        </span>
                      )}

                      {exercise.restOverrideSec !== null && (
                        <span className="template-item-meta">
                          Отдых упражнения:{' '}
                          {exercise.restOverrideSec} сек.
                        </span>
                      )}

                      {exercise.notes.trim() && (
                        <span className="template-exercise-notes">
                          {exercise.notes}
                        </span>
                      )}

                      {saved && (
                        <PlannedSetSummary
                          sets={exercise.sets}
                          context={{
                            exercise: saved.exerciseSnapshot,
                            setup: saved.setupSnapshot,
                            blockType: block.blockType,
                            rounds: block.rounds,
                          }}
                        />
                      )}
                    </div>
                    );
                  },
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
