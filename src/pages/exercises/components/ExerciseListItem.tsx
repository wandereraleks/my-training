
import {
  Dumbbell,
  Footprints,
  Accessibility,
  ChevronRight,
} from 'lucide-react';

import {
  ActivityType,
  MuscleRole,
} from '../../../entities/exercise/types';

import type {
  ExerciseLibraryItem,
} from '../types';

import ExerciseThumbnail from './ExerciseThumbnail';
interface ExerciseListItemProps {
  item: ExerciseLibraryItem;
  onClick: () => void;
}

export default function ExerciseListItem({
  item,
  onClick,
}: ExerciseListItemProps) {
  const { exercise, muscles, equipment } = item;

  const primaryMuscles = muscles
    .filter(
      (muscle) =>
        muscle.role === MuscleRole.PRIMARY,
    )
    .map((muscle) => muscle.group.name);

  const equipmentNames = equipment.map(
    (item) => item.name,
  );

  const Icon =
    exercise.activityType === ActivityType.CARDIO
      ? Footprints
      : exercise.activityType === ActivityType.STRENGTH
        ? Dumbbell
        : Accessibility;

  return (
    <button
      type="button"
      className="exercise-list-item"
      onClick={onClick}
    >
      
<ExerciseThumbnail
  fileId={item.coverFileId}
  exerciseName={item.exercise.name}
  fallback={<Icon size={24} />}
/>


      <div className="exercise-list-item-content">
        <div className="exercise-name">
          {exercise.name}
        </div>

        {primaryMuscles.length > 0 && (
          <div className="exercise-meta">
            {primaryMuscles.join(' · ')}
          </div>
        )}

        {equipmentNames.length > 0 && (
          <div className="exercise-meta">
            {equipmentNames.join(' · ')}
          </div>
        )}

        {exercise.isArchived && (
          <span className="exercise-archived">
            В архиве
          </span>
        )}
      </div>

      <ChevronRight
        size={18}
        className="exercise-chevron"
      />
    </button>
  );
}
