
import {
  useRef,
  useState,
} from 'react';

import {
  useLiveQuery,
} from 'dexie-react-hooks';

import {
  Archive,
  LoaderCircle,
  Plus,
  Repeat2,
} from 'lucide-react';

import {
  useUser,
} from '../../../app/providers/useUser';

import type {
  UUID,
} from '../../../entities/base';

import type {
  Exercise,
} from '../../../entities/exercise/model';

import {
  db,
} from '../../../db/database';

import {
  exerciseRepository,
} from '../../../db/repositories/exercise.repository';

import {
  exerciseAlternativeRepository,
} from '../../../db/repositories/exercise-alternative.repository';

import ExercisePicker from
  '../../exercise-picker/components/ExercisePicker';

import AlternativeForm from
  './AlternativeForm';

import AlternativeCard from
  './AlternativeCard';

import '../exercise-alternatives.css';

interface ExerciseAlternativeSectionProps {
  exerciseId: UUID;
}

type SectionMode =
  | 'LIST'
  | 'PICK'
  | 'CREATE';

export default function ExerciseAlternativeSection({
  exerciseId,
}: ExerciseAlternativeSectionProps) {
  const { currentUser } = useUser();

  const userId = currentUser.id;

  const [mode, setMode] =
    useState<SectionMode>('LIST');

  const [
    selectedExercise,
    setSelectedExercise,
  ] = useState<Exercise | null>(null);

  const [isBusy, setIsBusy] =
    useState(false);

  const [actionError, setActionError] =
    useState<string | null>(null);

  const [actionMessage, setActionMessage] =
    useState<string | null>(null);

  const actionRef = useRef(false);

  const result = useLiveQuery(
    async () => {
      try {
        const data = await db.transaction(
          'r',
          db.exercises,
          db.exerciseAlternatives,
          async () => {
            const source =
              await exerciseRepository.getById(
                userId,
                exerciseId,
              );

            if (!source) {
              throw new Error(
                'Упражнение не найдено',
              );
            }

            const alternatives =
              await exerciseAlternativeRepository.getAll(
                userId,
                exerciseId,
                {
                  includeArchived: true,
                },
              );

            const candidates =
              await exerciseAlternativeRepository.getCandidates(
                userId,
                exerciseId,
                {
                  sameActivityTypeOnly: false,
                },
              );

            return {
              source,
              alternatives,
              candidates,
            };
          },
        );

        return {
          data,
          error: null,
        };
      } catch (error) {
        return {
          data: null,

          error:
            error instanceof Error
              ? error.message
              : 'Не удалось загрузить альтернативы',
        };
      }
    },
    [userId, exerciseId],
  );

  async function runAction(
    action: () => Promise<void>,
    successMessage: string,
    rethrow = false,
  ): Promise<void> {
    if (actionRef.current) {
      if (rethrow) {
        throw new Error(
          'Другая операция ещё выполняется',
        );
      }

      return;
    }

    actionRef.current = true;

    setIsBusy(true);
    setActionError(null);
    setActionMessage(null);

    try {
      await action();

      setActionMessage(
        successMessage,
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Не удалось выполнить операцию';

      setActionError(message);

      if (rethrow) {
        throw error;
      }
    } finally {
      actionRef.current = false;
      setIsBusy(false);
    }
  }

  function openPicker() {
    if (actionRef.current) {
      return;
    }

    setActionError(null);
    setActionMessage(null);
    setSelectedExercise(null);
    setMode('PICK');
  }

  function handleSelect(
    exercise: Exercise,
  ) {
    setSelectedExercise(exercise);
    setMode('CREATE');
  }

  function closeEditor() {
    if (actionRef.current) {
      return;
    }

    setSelectedExercise(null);
    setActionError(null);
    setMode('LIST');
  }

  async function handleCreate(
    comment: string,
    createReverse: boolean,
  ): Promise<void> {
    if (!selectedExercise) {
      throw new Error(
        'Выбери упражнение',
      );
    }

    await runAction(
      async () => {
        await exerciseAlternativeRepository.create(
          userId,
          {
            exerciseId,

            alternativeId:
              selectedExercise.id,

            comment,
            createReverse,
          },
        );

        setSelectedExercise(null);
        setMode('LIST');
      },

      'Альтернатива добавлена',

      true,
    );
  }

  async function handleSaveComment(
    relationId: UUID,
    comment: string,
  ): Promise<void> {
    await runAction(
      async () => {
        await exerciseAlternativeRepository.updateComment(
          userId,
          relationId,
          comment,
        );
      },

      'Комментарий сохранён',

      true,
    );
  }

  async function handleMove(
    relationId: UUID,
    direction: -1 | 1,
  ): Promise<void> {
    if (!result?.data) {
      return;
    }

    const orderedIds =
      result.data.alternatives.map(
        (item) => item.relation.id,
      );

    const currentIndex =
      orderedIds.indexOf(relationId);

    const targetIndex =
      currentIndex + direction;

    if (
      currentIndex === -1 ||
      targetIndex < 0 ||
      targetIndex >= orderedIds.length
    ) {
      return;
    }

    [
      orderedIds[currentIndex],
      orderedIds[targetIndex],
    ] = [
      orderedIds[targetIndex],
      orderedIds[currentIndex],
    ];

    await runAction(
      async () => {
        await exerciseAlternativeRepository.reorder(
          userId,
          exerciseId,
          orderedIds,
        );
      },

      'Порядок альтернатив изменён',
    );
  }

  async function handleRemove(
    relationId: UUID,
  ): Promise<void> {
    await runAction(
      async () => {
        await exerciseAlternativeRepository.remove(
          userId,
          relationId,
        );
      },

      'Альтернатива удалена',
    );
  }

  if (result === undefined) {
    return (
      <div
        className="alternatives-empty"
        role="status"
      >
        <LoaderCircle
          size={30}
          className="alternatives-spinner"
        />

        <p>Загрузка альтернатив...</p>
      </div>
    );
  }

  if (!result.data) {
    return (
      <div
        className="alternative-error"
        role="alert"
      >
        {result.error}
      </div>
    );
  }

  const {
    source,
    alternatives,
    candidates,
  } = result.data;

  const activeCount =
    alternatives.filter(
      (item) =>
        !item.exercise.isArchived,
    ).length;

  const archivedCount =
    alternatives.length - activeCount;

  return (
    <section
      className="exercise-alternatives"
      aria-label="Альтернативные упражнения"
      aria-busy={isBusy}
    >
      {mode === 'PICK' ? (
        <ExercisePicker
          title="Добавить альтернативу"
          exercises={candidates}
          preferredActivityType={
            source.activityType
          }
          disabled={isBusy}
          onSelect={handleSelect}
          onCancel={closeEditor}
        />
      ) : mode === 'CREATE' &&
        selectedExercise ? (
        <AlternativeForm
          key={selectedExercise.id}
          sourceName={source.name}
          exercise={selectedExercise}
          disabled={isBusy}
          onSave={handleCreate}
          onChangeExercise={openPicker}
          onCancel={closeEditor}
        />
      ) : (
        <>
          <header className="alternatives-header">
            <h2>
              Альтернативные упражнения
            </h2>

            <span className="alternative-muted">
              {alternatives.length} шт.
            </span>
          </header>

          <p className="alternative-muted">
            Упражнения, которыми можно
            заменить текущее.
          </p>

          {source.isArchived && (
            <div className="alternatives-notice">
              <Archive size={20} />

              <p>
                Упражнение находится в архиве.
                Существующие связи доступны
                для управления, но добавление
                новых альтернатив недоступно.
              </p>
            </div>
          )}

          {actionError && (
            <div
              className="alternative-error"
              role="alert"
            >
              {actionError}
            </div>
          )}

          {actionMessage && (
            <div
              className="alternative-success"
              role="status"
            >
              {actionMessage}
            </div>
          )}

          {alternatives.length > 0 ? (
            <>
              <p className="alternative-muted">
                Активных: {activeCount}

                {archivedCount > 0 &&
                  ` · В архиве: ${archivedCount}`}
              </p>

              <div className="alternatives-list">
                {alternatives.map(
                  (item, index) => (
                    <AlternativeCard
                      key={item.relation.id}
                      item={item}
                      index={index}
                      total={
                        alternatives.length
                      }
                      disabled={isBusy}
                      onSaveComment={(
                        comment,
                      ) =>
                        handleSaveComment(
                          item.relation.id,
                          comment,
                        )
                      }
                      onMoveUp={() =>
                        handleMove(
                          item.relation.id,
                          -1,
                        )
                      }
                      onMoveDown={() =>
                        handleMove(
                          item.relation.id,
                          1,
                        )
                      }
                      onRemove={() =>
                        handleRemove(
                          item.relation.id,
                        )
                      }
                    />
                  ),
                )}
              </div>
            </>
          ) : (
            <div className="alternatives-empty">
              <Repeat2 size={36} />

              <h3>
                Альтернатив пока нет
              </h3>

              <p>
                Добавь подходящие упражнения
                из библиотеки.
              </p>
            </div>
          )}

          {!source.isArchived && (
            <button
              type="button"
              className="alternative-button alternative-add-button"
              disabled={isBusy}
              onClick={openPicker}
            >
              <Plus size={20} />
              Добавить альтернативу
            </button>
          )}
        </>
      )}
    </section>
  );
}

