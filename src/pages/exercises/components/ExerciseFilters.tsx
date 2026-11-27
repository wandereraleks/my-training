
import {
  ActivityType,
} from '../../../entities/exercise/types';

import type {
  MuscleGroup,
  Equipment,
} from '../../../entities/exercise/model';

import {
  DEFAULT_LIBRARY_FILTERS,
  type ExerciseLibraryFilters,
} from '../types';

interface ExerciseFiltersProps {
  filters: ExerciseLibraryFilters;
  muscleGroups: MuscleGroup[];
  equipment: Equipment[];
  onChange: (
    filters: ExerciseLibraryFilters,
  ) => void;
}

const ACTIVITY_OPTIONS: {
  value: ExerciseLibraryFilters['activityType'];
  label: string;
}[] = [
  { value: 'ALL', label: 'Все' },
  { value: ActivityType.STRENGTH, label: 'Силовые' },
  { value: ActivityType.CARDIO, label: 'Кардио' },
  { value: ActivityType.STRETCHING, label: 'Растяжка' },
  { value: ActivityType.MOBILITY, label: 'Мобильность' },
  { value: ActivityType.WARMUP, label: 'Разминка' },
];

export default function ExerciseFilters({
  filters,
  muscleGroups,
  equipment,
  onChange,
}: ExerciseFiltersProps) {
  function updateFilters(
    patch: Partial<ExerciseLibraryFilters>,
  ) {
    onChange({
      ...filters,
      ...patch,
    });
  }

  return (
    <div className="exercise-filter-panel">
      <label className="exercise-field">
        <span>Тип активности</span>

        <select
          value={filters.activityType}
          onChange={(event) =>
            updateFilters({
              activityType: event.target.value as
                ExerciseLibraryFilters['activityType'],
            })
          }
        >
          {ACTIVITY_OPTIONS.map((option) => (
            <option
              key={option.value}
              value={option.value}
            >
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="exercise-field">
        <span>Мышечная группа</span>

        <select
          value={filters.muscleGroupId ?? ''}
          onChange={(event) =>
            updateFilters({
              muscleGroupId:
                event.target.value || null,
            })
          }
        >
          <option value="">Все группы</option>

          {muscleGroups
            .filter((group) => group.parentId === null)
            .map((parent) => (
              <optgroup
                key={parent.id}
                label={parent.name}
              >
                <option value={parent.id}>
                  {parent.name} — все мышцы
                </option>

                {muscleGroups
                  .filter(
                    (group) =>
                      group.parentId === parent.id,
                  )
                  .map((child) => (
                    <option
                      key={child.id}
                      value={child.id}
                    >
                      {child.name}
                    </option>
                  ))}
              </optgroup>
            ))}
        </select>
      </label>

      <label className="exercise-field">
        <span>Оборудование</span>

        <select
          value={filters.equipmentId ?? ''}
          onChange={(event) =>
            updateFilters({
              equipmentId:
                event.target.value || null,
            })
          }
        >
          <option value="">
            Любое оборудование
          </option>

          {equipment.map((item) => (
            <option
              key={item.id}
              value={item.id}
            >
              {item.name}
            </option>
          ))}
        </select>
      </label>

      <label className="exercise-field">
        <span>Сортировка</span>

        <select
          value={filters.sortOrder}
          onChange={(event) =>
            updateFilters({
              sortOrder: event.target.value as
                ExerciseLibraryFilters['sortOrder'],
            })
          }
        >
          <option value="NAME_ASC">
            По названию А–Я
          </option>

          <option value="NAME_DESC">
            По названию Я–А
          </option>
        </select>
      </label>

      <label className="exercise-checkbox">
        <input
          type="checkbox"
          checked={filters.includeArchived}
          onChange={(event) =>
            updateFilters({
              includeArchived: event.target.checked,
            })
          }
        />

        Показывать архивные упражнения
      </label>

      <button
        type="button"
        className="exercise-secondary-button"
        onClick={() =>
          onChange({ ...DEFAULT_LIBRARY_FILTERS })
        }
      >
        Сбросить фильтры
      </button>
    </div>
  );
}
