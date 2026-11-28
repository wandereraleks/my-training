
import { Layers, Plus } from 'lucide-react';

import type {
  TemplateBlockInput,
} from '../../../entities/workout-template/inputs';

import type {
  BlockType,
} from '../../../entities/workout-template/types';

import type {
  WorkoutTemplateDetails,
} from '../../../entities/workout-template/read-models';

const BLOCK_TYPE_LABELS: Record<BlockType, string> = {
  WARMUP: 'Разминка',
  SEQUENTIAL: 'Последовательный блок',
  CIRCUIT: 'Круговая тренировка',
  SUPERSET: 'Суперсет',
  INTERVAL: 'Интервальный блок',
  CARDIO: 'Кардио',
  STRETCHING: 'Растяжка',
};

interface Props {
  blocks: TemplateBlockInput[];
  details?: WorkoutTemplateDetails;
  isEditor?: boolean;
}

export default function TemplateStructure({
  blocks,
  details,
  isEditor = false,
}: Props) {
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
          <p>
            {isEditor
              ? 'Можно сохранить шаблон и наполнить его позже.'
              : 'Структура тренировки ещё не заполнена.'}
          </p>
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
                <div className="template-section-heading">
                  <strong>
                    {block.name || BLOCK_TYPE_LABELS[block.blockType]}
                  </strong>
                </div>

                <span className="template-item-meta">
                  {BLOCK_TYPE_LABELS[block.blockType]}
                  {' · '}
                  {block.exercises.length} упр.
                  {' · '}
                  {setCount} подх.
                </span>

                {block.rounds > 1 && (
                  <span className="template-item-meta">
                    Раундов: {block.rounds}
                  </span>
                )}

                {block.exercises.map((exercise, exerciseIndex) => {
                  const snapshot =
                    details?.blocks[index]
                      ?.exercises[exerciseIndex]
                      ?.exercise.exerciseSnapshot;

                  return (
                    <div
                      className="template-structure-exercise"
                      key={exerciseIndex}
                    >
                      <span>
                        {exerciseIndex + 1}.{' '}
                        {snapshot?.name ?? 'Упражнение'}
                      </span>

                      <span className="template-item-meta">
                        {exercise.sets.length} подх.
                      </span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {isEditor && (
        <>
          <button
            type="button"
            className="template-secondary-button"
            disabled
          >
            <Plus size={18} />
            Добавить блок
          </button>

          <span className="template-editor-hint">
            Управление блоками появится на следующем этапе.
          </span>
        </>
      )}
    </section>
  );
}
