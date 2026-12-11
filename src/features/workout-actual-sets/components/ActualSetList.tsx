import {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  workoutSaveRegistry,
} from '../workout-save-registry';

import { actualSetOperationQueue } from '../operation-queue';

import { useUser }
  from '../../../app/providers/useUser';

import type {
  WorkoutExerciseDetails,
} from '../../../entities/workout/read-models';

import type {
  WorkoutBlock,
} from '../../../entities/workout/model';

import type {
  SetContext,
} from '../../template-sets/types';

import {
  WorkoutExerciseStatus,
  ActualSetStatus,
} from '../../../entities/workout/types';

import {
  workoutRepository,
} from '../../../db/repositories/workout.repository';

import ActualSetCard from './ActualSetCard';
import ActualSetPairCard from './ActualSetPairCard';

import type {
  ActualSet,
  PlannedSet,
} from '../../../entities/workout/model';

import {
  groupActualSets,
} from '../actual-set-grouping';
import AddActualSetButton from './AddActualSetButton';

import '../workout-actual-sets.css';

interface Props {
  details: WorkoutExerciseDetails;
  linkedPlannedSets?: PlannedSet[];
  roundNumber?: number;
  block: WorkoutBlock;
  disabled?: boolean;
}

export default function ActualSetList({
  details,
  linkedPlannedSets,
  roundNumber,
  block,
  disabled = false,
}: Props) {
  const { currentUser } = useUser();

  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');

  const pendingRef = useRef(0);

  const { exercise } = details;

  const allPlannedSets =
    linkedPlannedSets ?? details.plannedSets;

  const plannedSets = roundNumber === undefined
    ? allPlannedSets
    : allPlannedSets.filter(
        set => set.roundNumber === roundNumber,
      );

  const actualSets = roundNumber === undefined
    ? details.actualSets
    : details.actualSets.filter(
        set => set.roundNumber === roundNumber,
      );

  const context: SetContext = {
    exercise: exercise.exerciseSnapshot,
    setup: exercise.setupSnapshot,
    blockType: block.blockType,
    rounds: block.rounds,
  };

  const isProtected =
    exercise.status === WorkoutExerciseStatus.EXCLUDED ||
    exercise.status === WorkoutExerciseStatus.REPLACED;

  const isDisabled =
    disabled || isProtected;

  const plannedById = new Map(
    plannedSets.map(set => [set.id, set]),
  );

  const groups = groupActualSets(
    actualSets,
    exercise.exerciseSnapshot.isUnilateral,
  );

  const orderedSets = groups.flatMap(group =>
    group.kind === 'PAIR'
      ? [group.left, group.right]
      : [group.set],
  );

  const [expandedSetId, setExpandedSetId] =
    useState<string | null>(() =>
      orderedSets.find(
        set => set.status === ActualSetStatus.PENDING,
      )?.id ?? null,
    );

  const switchingSetRef = useRef(false);

  const [isSwitchingSet, setIsSwitchingSet] =
    useState(false);

  const previousStatusesRef = useRef(
    new Map(
      orderedSets.map(set => [set.id, set.status]),
    ),
  );

  async function toggleSet(id: string) {
    if (switchingSetRef.current) {
      return;
    }

    switchingSetRef.current = true;
    setIsSwitchingSet(true);
    setError('');

    try {
      await workoutSaveRegistry.flushExercise(
        exercise.id,
      );

      setExpandedSetId(
        current => current === id ? null : id,
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Не удалось сохранить подход.',
      );
    } finally {
      switchingSetRef.current = false;
      setIsSwitchingSet(false);
    }
  }

  const latestSetsRef = useRef(orderedSets);

  useEffect(() => {
    latestSetsRef.current = orderedSets;
  }, [orderedSets]);

  useEffect(() => {
    if (
      isDisabled ||
      switchingSetRef.current
    ) {
      return;
    }

    const previous = previousStatusesRef.current;

    previousStatusesRef.current = new Map(
      orderedSets.map(set => [set.id, set.status]),
    );

    const index = orderedSets.findIndex(
      set => set.id === expandedSetId,
    );

    const current = orderedSets[index];

    const added = expandedSetId === null
      ? orderedSets.find(set =>
          !previous.has(set.id) &&
          set.status === ActualSetStatus.PENDING
        )
      : undefined;

    if (expandedSetId === null && !added) {
      return;
    }

    if (
      current &&
      (
        previous.get(current.id) !== ActualSetStatus.PENDING ||
        current.status === ActualSetStatus.PENDING
      )
    ) {
      return;
    }

    let cancelled = false;

    async function autoAdvance() {
      switchingSetRef.current = true;

      try {
        await workoutSaveRegistry.flushExercise(
          exercise.id,
        );

        if (cancelled) return;

        const sets = latestSetsRef.current;
        const latestIndex = sets.findIndex(
          set => set.id === expandedSetId,
        );

        if (
          latestIndex >= 0 &&
          sets[latestIndex].status === ActualSetStatus.PENDING
        ) {
          return;
        }

        const next = added
          ? sets.find(set =>
              set.id === added.id &&
              set.status === ActualSetStatus.PENDING
            )
          : sets.slice(latestIndex + 1).find(
              set => set.status === ActualSetStatus.PENDING,
            ) ?? sets.find(
              set => set.status === ActualSetStatus.PENDING,
            );

        setExpandedSetId(value =>
          value === expandedSetId
            ? next?.id ?? null
            : value,
        );
      } catch (error) {
        if (!cancelled) {
          setError(
            error instanceof Error
              ? error.message
              : 'Не удалось сохранить подход.',
          );
        }
      } finally {
        switchingSetRef.current = false;
      }
    }

    void autoAdvance();

    return () => {
      cancelled = true;
    };
  }, [
    orderedSets,
    expandedSetId,
    isDisabled,
    exercise.id,
  ]);

  async function runOperation(
    key: string,
    operation: () => Promise<unknown>,
  ): Promise<void> {
    if (isProtected) {
      throw new Error(
        'Редактирование недоступно.',
      );
    }

    pendingRef.current += 1;
    setIsBusy(true);
    setError('');

    try {
      await actualSetOperationQueue.enqueue(key, operation);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Не удалось сохранить изменения.',
      );

      throw error;
    } finally {
      pendingRef.current -= 1;
      setIsBusy(pendingRef.current > 0);
    }
  }

  function runAction(
    key: string,
    operation: () => Promise<unknown>,
  ): Promise<void> {
    return runOperation(key, operation);
  }

  function renderSet(set: ActualSet) {
    return (
      <ActualSetCard
          key={set.id}
          set={set}
          plannedSet={
            set.plannedSetId !== null
              ? plannedById.get(set.plannedSetId)
              : undefined
          }
          context={context}
          disabled={isDisabled || isSwitchingSet}
          isExpanded={expandedSetId === set.id}
          onToggle={() => {
            void toggleSet(set.id);
          }}
          onChange={input =>
            runOperation(set.id, () =>
              workoutRepository.updateActualSet(
                currentUser.id,
                set.id,
                input,
              ),
            )
          }
          onComplete={() =>
            runAction(set.id, () =>
              workoutRepository.completeActualSet(
                currentUser.id,
                set.id,
              ),
            )
          }
          onSkip={() =>
            runAction(set.id, () =>
              workoutRepository.skipActualSet(
                currentUser.id,
                set.id,
              ),
            )
          }
          onReset={() =>
            runAction(set.id, () =>
              workoutRepository.resetActualSetStatus(
                currentUser.id,
                set.id,
              ),
            )
          }
          onRemove={() => {
            if (
              set.status === 'COMPLETED' &&
              !window.confirm(
                'Удалить выполненный внеплановый подход? Его результат будет потерян.',
              )
            ) {
              return;
            }

            return runAction(set.id, () =>
              workoutRepository.removeActualSet(
                currentUser.id,
                set.id,
              ),
            );
          }}
        />
    );
  }

  return (
    <div className="actual-set-list">
      <h4>
        Подходы · {
          actualSets.filter(
            set => set.status === ActualSetStatus.COMPLETED,
          ).length
        }/{actualSets.length}
      </h4>

      {groups.length === 0 && (
        <p className="actual-set-empty">
          Подходы отсутствуют.
        </p>
      )}

      {groups.map(group =>
        group.kind === 'PAIR' ? (
          <ActualSetPairCard
            key={group.id}
            pairNumber={group.pairNumber}
            roundNumber={group.roundNumber}
            left={group.left}
            right={group.right}
          >
            {renderSet(group.left)}
            {renderSet(group.right)}
          </ActualSetPairCard>
        ) : renderSet(group.set),
      )}

      <AddActualSetButton
        exercise={exercise}
        block={block}
        actualSets={actualSets}
        roundNumber={roundNumber}
        disabled={
          isDisabled ||
          isBusy ||
          exercise.status === WorkoutExerciseStatus.SKIPPED
        }
        onAdd={input =>
          runOperation(exercise.id, () =>
            workoutRepository.addActualSet(
              currentUser.id,
              input,
            ),
          )
        }
      />

      {isBusy && (
        <span
          className="actual-set-saving"
          role="status"
        >
          Сохранение…
        </span>
      )}

      {error && (
        <div
          className="actual-set-error"
          role="alert"
        >
          {error}
        </div>
      )}
    </div>
  );
}
