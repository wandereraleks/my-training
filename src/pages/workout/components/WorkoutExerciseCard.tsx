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
  index: number;
  blockType: BlockType;
  rounds: number;
  block: WorkoutBlock;
  workoutStatus: WorkoutStatus;
  isExpanded: boolean;
  onToggle: () => void;
}

export function WorkoutExerciseCard({
  item,
  index,
  blockType,
  rounds,
  block,
  workoutStatus,
  isExpanded,
  onToggle,
}: Props) {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    exercise,
    plannedSets,
    actualSets,
  } = item;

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
            onClick={() =>
              navigate(
                getExerciseDetailsRoute(exercise.exerciseId),
                {
                  state: {
                    returnToWorkout:
                      location.pathname + location.search,
                  },
                },
              )
            }
          >
            <BookOpen size={20} />
            <span>Техника, фото и видео</span>
            <ChevronRight size={18} />
          </button>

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

          <h3 className="workout-plan-heading">
            Плановые подходы
          </h3>

          {workoutStatus !== 'PLANNED' ? (
            <ActualSetList
              details={item}
              block={block}
              disabled={workoutStatus !== 'IN_PROGRESS'}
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
