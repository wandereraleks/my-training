import {
  getLinkedPlannedSets,
} from '../../../entities/workout/linked-planned-sets';

import type {
  ExerciseManagementActions,
} from '../../../features/workout-exercise-management/types';

import type {
  WorkoutBlockDetails,
} from '../../../entities/workout/read-models';

import type {
  WorkoutStatus,
} from '../../../entities/workout-types';

import type {
  UUID,
} from '../../../entities/base';

import {
  calculateBlockRoundsProgress,
} from '../../../entities/workout/block-progress';

import {
  CheckCircle2,
  SkipForward,
} from 'lucide-react';

import {
  WorkoutExerciseCard,
} from './WorkoutExerciseCard';

import {
  getRoundExercise,
  isExerciseVisible,
} from '../round-execution';

import './round-block.css';

interface Props {
  item: WorkoutBlockDetails;
  workoutStatus: WorkoutStatus;
  roundNumber: number;
  expandedId: UUID | null;
  isSwitching: boolean;
  onSelectRound: (round: number) => void;
  onToggleExercise: (id: UUID) => void;
  getManagementActions?: (
    exerciseId: UUID,
  ) => ExerciseManagementActions | undefined;
}

export default function RoundBlock({
  item,
  workoutStatus,
  roundNumber,
  expandedId,
  isSwitching,
  onSelectRound,
  onToggleExercise,
  getManagementActions,
}: Props) {
  const rounds = calculateBlockRoundsProgress(item);

  const current = rounds.find(
    round => round.roundNumber === roundNumber,
  );

  return (
    <div className="round-execution">
      <nav
        className="round-execution-tabs"
        aria-label="Раунды блока"
      >
        {rounds.map(round => (
          <button
            key={round.roundNumber}
            type="button"
            className={[
              'round-execution-tab',
              round.roundNumber === roundNumber
                ? 'is-selected'
                : '',
              round.isProcessed
                ? 'is-processed'
                : '',
            ].filter(Boolean).join(' ')}
            aria-pressed={
              round.roundNumber === roundNumber
            }
            disabled={isSwitching}
            onClick={() =>
              onSelectRound(round.roundNumber)
            }
          >
            <span className="round-execution-tab-title">
              {round.isProcessed && (
                round.completionPercent === 100
                  ? <CheckCircle2 size={16} />
                  : <SkipForward size={16} />
              )}

              Раунд {round.roundNumber}
            </span>

            <span className="workout-muted">
              {round.completedPlannedSetCount}/
              {round.plannedSetCount}
            </span>
          </button>
        ))}
      </nav>

      {current && (
        <div className="round-execution-summary">
          <div className="round-execution-summary-heading">
            <strong>
              Раунд {roundNumber} из {item.block.rounds}
            </strong>

            <span className="workout-muted">
              {current.completionPercent}%
            </span>
          </div>

          <progress
            value={current.completionPercent}
            max={100}
            aria-label="Прогресс раунда"
          />

          {current.skippedActualSetCount > 0 && (
            <span className="workout-muted">
              Пропущено: {current.skippedActualSetCount}
            </span>
          )}

          {current.extraSetCount > 0 && (
            <span className="workout-muted">
              Дополнительные: {
                current.extraCompletedSetCount
              }/{current.extraSetCount}
            </span>
          )}

          {current.isProcessed && (
            <span className="round-execution-processed">
              {current.completionPercent === 100
                ? 'Раунд выполнен'
                : 'Раунд обработан'}
            </span>
          )}
        </div>
      )}

      {item.exercises
        .filter(exercise =>
          isExerciseVisible(exercise, workoutStatus)
        )
        .map((exercise, index) => {
        const roundExercise = getRoundExercise(
          exercise,
          roundNumber,
        );

        if (
          roundExercise.plannedSets.length === 0 &&
          roundExercise.actualSets.length === 0
        ) {
          return null;
        }

        return (
          <WorkoutExerciseCard
            key={`${exercise.exercise.id}:${roundNumber}`}
            item={exercise}
            linkedPlannedSets={
              getLinkedPlannedSets(
                exercise,
                item.exercises,
              )
            }
            index={index}
            blockType={item.block.blockType}
            rounds={item.block.rounds}
            block={item.block}
            roundNumber={roundNumber}
            workoutStatus={workoutStatus}
            isExpanded={
              expandedId === exercise.exercise.id
            }
            isSwitching={isSwitching}
            managementActions={
              getManagementActions?.(exercise.exercise.id)
            }
            onToggle={() =>
              onToggleExercise(exercise.exercise.id)
            }
          />
        );
      })}
    </div>
  );
}
