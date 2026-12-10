import { useRef, useState } from 'react';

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

  const busyRef = useRef(false);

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
    disabled || isBusy || isProtected;

  const plannedById = new Map(
    plannedSets.map(set => [set.id, set]),
  );

  const groups = groupActualSets(
    actualSets,
    exercise.exerciseSnapshot.isUnilateral,
  );

  async function runOperation(
    operation: () => Promise<unknown>,
  ): Promise<void> {
    if (
      busyRef.current ||
      disabled ||
      isProtected
    ) {
      throw new Error(
        'Дождитесь завершения текущей операции.',
      );
    }

    busyRef.current = true;
    setIsBusy(true);
    setError('');

    try {
      await operation();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Не удалось сохранить изменения.',
      );

      throw error;
    } finally {
      busyRef.current = false;
      setIsBusy(false);
    }
  }

  function runAction(
    operation: () => Promise<unknown>,
  ) {
    void runOperation(operation).catch(() => {
      // Ошибка уже отображается в интерфейсе.
    });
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
            runOperation(() =>
              workoutRepository.updateActualSet(
                currentUser.id,
                set.id,
                input,
              ),
            )
          }
          onComplete={() =>
            runAction(() =>
              workoutRepository.completeActualSet(
                currentUser.id,
                set.id,
              ),
            )
          }
          onSkip={() =>
            runAction(() =>
              workoutRepository.skipActualSet(
                currentUser.id,
                set.id,
              ),
            )
          }
          onReset={() =>
            runAction(() =>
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

            runAction(() =>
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
          exercise.status === WorkoutExerciseStatus.SKIPPED
        }
        onAdd={input =>
          runOperation(() =>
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
