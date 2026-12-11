import type {
  PlannedSet,
} from '../../../entities/workout/model';

import ExerciseActionsMenu from
  '../../../features/workout-exercise-management/components/ExerciseActionsMenu';

import type {
  ExerciseManagementActions,
} from '../../../features/workout-exercise-management/types';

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
  linkedPlannedSets?: PlannedSet[];
  roundNumber?: number;
  index: number;
  blockType: BlockType;
  rounds: number;
  block: WorkoutBlock;
  workoutStatus: WorkoutStatus;
  isExpanded: boolean;
  isSwitching: boolean;
  onToggle: () => void;
  managementActions?: ExerciseManagementActions;
}

export function WorkoutExerciseCard({
  item,
  linkedPlannedSets,
  roundNumber,
  index,
  blockType,
  rounds,
  block,
  workoutStatus,
  isExpanded,
  isSwitching,
  onToggle,
  managementActions,
}: Props) {
  const navigate = useNavigate();
  const location = useLocation();

  const navigatingRef = useRef(false);

  const [isNavigating, setIsNavigating] =
    useState(false);

  const [navigationError, setNavigationError] =
    useState('');

  const { exercise } = item;

  const isInactive =
    exercise.status === 'EXCLUDED' ||
    exercise.status === 'REPLACED';

  const allPlannedSets =
    linkedPlannedSets ?? item.plannedSets;

  const plannedSets = roundNumber === undefined
    ? allPlannedSets
    : allPlannedSets.filter(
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

  const completedActualCount = actualSets.filter(
    set => set.status === 'COMPLETED',
  ).length;

  const displayTotal = plannedSets.length > 0
    ? plannedSets.length
    : actualSets.length;

  const displayCompleted = plannedSets.length > 0
    ? completedCount
    : completedActualCount;

  const isCompleted =
    !isInactive &&
    displayTotal > 0 &&
    displayCompleted === displayTotal;

  return (
    <article
      className={[
        'workout-exercise-card',
        isExpanded ? 'expanded' : '',
        isInactive ? 'is-inactive' : '',
      ].filter(Boolean).join(' ')}
    >
      <div className="workout-exercise-header-row">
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
            {exercise.status === 'EXCLUDED'
              ? 'Исключено'
              : exercise.status === 'REPLACED'
                ? 'Заменено'
                : `${displayCompleted} из ${displayTotal} подходов`}

            {!isInactive && exercise.origin === 'MANUAL'
              && ' · Вне плана'}

            {!isInactive && exercise.origin === 'REPLACEMENT'
              && ' · Замена'}
          </span>
        </span>

        {isExpanded
          ? <ChevronUp size={20} />
          : <ChevronDown size={20} />}
      </button>

      {workoutStatus === 'IN_PROGRESS' &&
        managementActions &&
        !isInactive && (
          <ExerciseActionsMenu
            item={item}
            disabled={isSwitching || isNavigating}
            {...managementActions}
          />
        )}
      </div>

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

          {exercise.origin === 'REPLACEMENT' && (
            <p className="workout-muted">
              Плановые значения относятся к исходному
              упражнению и приведены для справки.
            </p>
          )}

          {workoutStatus !== 'PLANNED' ? (
            <ActualSetList
              key={roundNumber ?? 'all'}
              details={item}
              linkedPlannedSets={allPlannedSets}
              roundNumber={roundNumber}
              block={block}
              disabled={
                workoutStatus !== 'IN_PROGRESS' ||
                isInactive ||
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
