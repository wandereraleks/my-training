import { useRef, useState } from 'react';

import {
  workoutSaveRegistry,
} from '../../../features/workout-actual-sets/workout-save-registry';

import type { WorkoutBlock } from '../../../entities/workout/model';
import type { WorkoutStatus } from '../../../entities/workout-types';
import ActualSetList from '../../../features/workout-actual-sets/components/ActualSetList';

import { useNavigate, useLocation } from 'react-router-dom';
import { BookOpen, ChevronRight } from 'lucide-react';
import { getExerciseDetailsRoute } from '../../../shared/config/routes';

import {
  ChevronDown,
  ChevronUp,
  CheckCircle2,
} from 'lucide-react';

import type {
  WorkoutExerciseDetails,
} from '../../../entities/workout/read-models';

import type {
  BlockType,
} from '../../../entities/workout-template/types';

import PlannedSetSummary from '../../../features/template-sets/components/PlannedSetSummary';

interface Props {
  item: WorkoutExerciseDetails;
  roundNumber?: number;
  index: number;
  blockType: BlockType;
  rounds: number;
  block: WorkoutBlock;
  workoutStatus: WorkoutStatus;
  isExpanded: boolean;
  isSwitching: boolean;
  onToggle: () => void;
}

export function WorkoutExerciseCard({
  item,
  roundNumber,
  index,
  blockType,
  rounds,
  block,
  workoutStatus,
  isExpanded,
  isSwitching,
  onToggle,
}: Props) {
  const navigate = useNavigate();
  const location = useLocation();

  const navigatingRef = useRef(false);

  const [isNavigating, setIsNavigating] =
    useState(false);

  const [navigationError, setNavigationError] =
    useState('');

  const { exercise } = item;

  const plannedSets = roundNumber === undefined
    ? item.plannedSets
    : item.plannedSets.filter(
        set => set.roundNumber === roundNumber,
      );

  const actualSets = roundNumber === undefined
    ? item.actualSets
    : item.actualSets.filter(
        set => set.roundNumber === roundNumber,
      );

  async function openTechnique() {
    if (
      navigatingRef.current ||
      isSwitching
    ) {
      return;
    }

    navigatingRef.current = true;
    setIsNavigating(true);
    setNavigationError('');

    try {
      await workoutSaveRegistry.flushExercise(
        exercise.id,
      );

      navigate(
        getExerciseDetailsRoute(exercise.exerciseId),
        {
          state: {
            returnToWorkout:
              location.pathname + location.search,
          },
        },
      );
    } catch (error) {
      setNavigationError(
        error instanceof Error
          ? error.message
          : 'Не удалось сохранить упражнение.',
      );
    } finally {
      navigatingRef.current = false;
      setIsNavigating(false);
    }
  }

  const completedPlanIds = new Set(
    actualSets
      .filter(set => set.status === 'COMPLETED')
      .map(set => set.plannedSetId),
  );

  const completedCount = plannedSets.filter(
    set => completedPlanIds.has(set.id),
  ).length;

  const isCompleted =
    plannedSets.length > 0 &&
    completedCount === plannedSets.length;

  return (
    <article
      className={[
        'workout-exercise-card',
        isExpanded ? 'expanded' : '',
      ].filter(Boolean).join(' ')}
    >
      <button
        type="button"
        className="workout-exercise-toggle"
        aria-expanded={isExpanded}
        disabled={isSwitching || isNavigating}
        onClick={onToggle}
      >
        {isCompleted && (
          <CheckCircle2
            size={22}
            className="workout-exercise-completed"
          />
        )}

        <span className="workout-exercise-heading">
          <strong>
            {index + 1}. {exercise.exerciseSnapshot.name}
          </strong>

          <span className="workout-muted">
            {completedCount} из {plannedSets.length}
            {' подходов'}
          </span>
        </span>

        {isExpanded
          ? <ChevronUp size={20} />
          : <ChevronDown size={20} />}
      </button>

      {isExpanded && (
        <div className="workout-exercise-content">
          <button
            type="button"
            className="workout-technique-button"
            disabled={isSwitching || isNavigating}
            onClick={() => {
              void openTechnique();
            }}
          >
            <BookOpen size={20} />
            <span>Техника, фото и видео</span>
            <ChevronRight size={18} />
          </button>

          {navigationError && (
            <p
              className="actual-set-error"
              role="alert"
            >
              {navigationError}
            </p>
          )}

          {isNavigating && (
            <p
              className="workout-muted"
              role="status"
            >
              Сохранение упражнения…
            </p>
          )}

          {exercise.setupSnapshot && (
            <div className="workout-setup-summary">
              <span className="workout-muted">
                Настройка тренажёра
              </span>

              <strong>
                {exercise.setupSnapshot.name}
              </strong>

              {exercise.setupSnapshot.manufacturer && (
                <span>
                  {exercise.setupSnapshot.manufacturer}
                  {' '}
                  {exercise.setupSnapshot.model}
                </span>
              )}

              {exercise.setupSnapshot.parameters.map(
                parameter => (
                  <div
                    key={parameter.id}
                    className="workout-setup-parameter"
                  >
                    <span>{parameter.name}</span>
                    <strong>
                      {parameter.value}
                      {parameter.unit
                        ? ` ${parameter.unit}`
                        : ''}
                    </strong>
                  </div>
                ),
              )}

              {exercise.setupSnapshot.barWeightKg !== null && (
                <span>
                  Вес грифа: {exercise.setupSnapshot.barWeightKg} кг
                </span>
              )}

              {exercise.setupSnapshot.instructions && (
                <p>{exercise.setupSnapshot.instructions}</p>
              )}

              {exercise.setupSnapshot.notes && (
                <p>{exercise.setupSnapshot.notes}</p>
              )}
            </div>
          )}

          {workoutStatus === 'PLANNED' && (
            <h3 className="workout-plan-heading">
              Плановые подходы
            </h3>
          )}

          {workoutStatus !== 'PLANNED' ? (
            <ActualSetList
              key={roundNumber ?? 'all'}
              details={item}
              roundNumber={roundNumber}
              block={block}
              disabled={
                workoutStatus !== 'IN_PROGRESS' ||
                isSwitching ||
                isNavigating
              }
            />
          ) : plannedSets.length === 0 ? (
            <p className="workout-muted">
              Нет плановых подходов
            </p>
          ) : (
            <PlannedSetSummary
              sets={plannedSets.map(set => ({
                ...set,
                restOverrideSec: null,
              }))}
              context={{
                exercise: exercise.exerciseSnapshot,
                setup: exercise.setupSnapshot,
                blockType,
                rounds,
              }}
            />
          )}
        </div>
      )}
    </article>
  );
}
