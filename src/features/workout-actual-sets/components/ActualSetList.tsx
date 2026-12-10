import { useRef, useState } from 'react';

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
} from '../../../entities/workout/types';

import {
  workoutRepository,
} from '../../../db/repositories/workout.repository';

import ActualSetCard from './ActualSetCard';
import ActualSetPairCard from './ActualSetPairCard';

import type {
  ActualSet,
} from '../../../entities/workout/model';

import {
  groupActualSets,
} from '../actual-set-grouping';
import AddActualSetButton from './AddActualSetButton';

import '../workout-actual-sets.css';

interface Props {
  details: WorkoutExerciseDetails;
  block: WorkoutBlock;
  disabled?: boolean;
}

export default function ActualSetList({
  details,
  block,
  disabled = false,
}: Props) {
  const { currentUser } = useUser();

  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');

  const pendingRef = useRef(0);

  const {
    exercise,
    plannedSets,
    actualSets,
  } = details;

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
          disabled={isDisabled}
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
      <h4>Выполнение упражнения</h4>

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
