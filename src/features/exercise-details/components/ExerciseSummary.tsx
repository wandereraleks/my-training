
import {
  Timer,
  Dumbbell,
  TrendingUp,
  Archive,
} from 'lucide-react';

import type {
  ExerciseDetailsData,
} from '../types';

import {
  ACTIVITY_OPTIONS,
  LOAD_OPTIONS,
  WEIGHT_MODE_OPTIONS,
} from '../../exercise-management/form.config';

interface ExerciseSummaryProps {
  data: ExerciseDetailsData;
}

export default function ExerciseSummary({
  data,
}: ExerciseSummaryProps) {
  const { exercise, equipment } = data;

  const activityLabel =
    ACTIVITY_OPTIONS.find(
      (item) =>
        item.value === exercise.activityType,
    )?.label ?? exercise.activityType;

  const loadLabel =
    LOAD_OPTIONS.find(
      (item) =>
        item.value === exercise.loadType,
    )?.label ?? exercise.loadType;

  const weightLabel =
    WEIGHT_MODE_OPTIONS.find(
      (item) =>
        item.value === exercise.weightMode,
    )?.label;

  return (
    <section className="exercise-summary">
      <h1>{exercise.name}</h1>

      <p className="details-muted">
        {activityLabel}

        {equipment.length > 0 &&
          ` · ${equipment
            .map((item) => item.name)
            .join(', ')}`}
      </p>

      {exercise.isArchived && (
        <div className="details-archive-label">
          <Archive size={16} />
          В архиве
        </div>
      )}

      {exercise.description && (
        <p className="details-description">
          {exercise.description}
        </p>
      )}

      <div className="exercise-summary-grid">
        <div className="exercise-summary-item">
          <Timer size={20} />

          <small>Отдых</small>

          <strong>
            {exercise.defaultRestSec === 0
              ? 'Без таймера'
              : `${exercise.defaultRestSec} сек.`}
          </strong>
        </div>

        <div className="exercise-summary-item">
          <Dumbbell size={20} />

          <small>Нагрузка</small>

          <strong>{loadLabel}</strong>

          {weightLabel && (
            <small>{weightLabel}</small>
          )}
        </div>

        <div className="exercise-summary-item">
          <TrendingUp size={20} />

          <small>Прогрессия</small>

          <strong>
            {exercise.progressionEnabled
              ? 'Включена'
              : 'Выключена'}
          </strong>

          {exercise.progressionEnabled &&
            exercise.weightIncrementKg !== null && (
              <small>
                +{exercise.weightIncrementKg} кг
              </small>
            )}
        </div>
      </div>

      {exercise.isUnilateral && (
        <p className="details-muted">
          Раздельный учёт левой и правой стороны
        </p>
      )}
    </section>
  );
}
