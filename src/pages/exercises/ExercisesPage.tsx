
import { useState } from 'react';

import {
  Plus,
  Search,
  SlidersHorizontal,
} from 'lucide-react';

import {
  ActivityType,
} from '../../entities/exercise/types';

import {
  DEFAULT_LIBRARY_FILTERS,
  type ExerciseLibraryFilters,
} from './types';

import {
  useExerciseLibrary,
} from './hooks/useExerciseLibrary';

import ExerciseListItem
  from './components/ExerciseListItem';

import ExerciseFilters
  from './components/ExerciseFilters';

import ExerciseEmptyState
  from './components/ExerciseEmptyState';


import { useNavigate } from 'react-router-dom';

import {
  ROUTES,
  getExerciseDetailsRoute,
} from '../../shared/config/routes';

import './exercises.css';

const QUICK_FILTERS: {
  value: ExerciseLibraryFilters['activityType'];
  label: string;
}[] = [
  { value: 'ALL', label: 'Все' },
  { value: ActivityType.STRENGTH, label: 'Силовые' },
  { value: ActivityType.CARDIO, label: 'Кардио' },
  { value: ActivityType.STRETCHING, label: 'Растяжка' },
];

export default function ExercisesPage() {
  const navigate = useNavigate();
  const [filters, setFilters] =
    useState<ExerciseLibraryFilters>({
      ...DEFAULT_LIBRARY_FILTERS,
    });

  const [showFilters, setShowFilters] =
    useState(false);



  const {
    items,
    activeCount,
    filteredCount,
    muscleGroups,
    equipment,
    isLoading,
    error,
  } = useExerciseLibrary(filters);

  const hasFilters =
    filters.search.trim() !== '' ||
    filters.activityType !== 'ALL' ||
    filters.muscleGroupId !== null ||
    filters.equipmentId !== null ||
    filters.includeArchived ||
    filters.sortOrder !== 'NAME_ASC';

  function resetFilters() {
    setFilters({
      ...DEFAULT_LIBRARY_FILTERS,
    });
  }

  function handleCreate() {
  navigate(ROUTES.EXERCISE_CREATE);
}

  return (
    <section className="exercises-page">
      <div className="exercises-heading">
        <h1>Упражнения</h1>

        <button
          type="button"
          className="exercise-primary-button"
          onClick={handleCreate}
        >
          <Plus size={18} />
          Добавить
        </button>
      </div>

      <div className="exercise-search-row">
        <div className="exercise-search">
          <Search size={19} />

          <input
            type="search"
            aria-label="Поиск упражнений"
            placeholder="Поиск упражнения..."
            value={filters.search}
            onChange={(event) =>
              setFilters((previous) => ({
                ...previous,
                search: event.target.value,
              }))
            }
          />
        </div>

        <button
          type="button"
          className={
            'exercise-filter-toggle' +
            (hasFilters ? ' has-filters' : '')
          }
          aria-label="Фильтры"
          aria-expanded={showFilters}
          onClick={() =>
            setShowFilters((previous) => !previous)
          }
        >
          <SlidersHorizontal size={21} />
        </button>
      </div>

      <div className="exercise-quick-filters">
        {QUICK_FILTERS.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={
              filters.activityType === option.value
            }
            className={
              'exercise-filter-chip' +
              (
                filters.activityType === option.value
                  ? ' active'
                  : ''
              )
            }
            onClick={() =>
              setFilters((previous) => ({
                ...previous,
                activityType: option.value,
              }))
            }
          >
            {option.label}
          </button>
        ))}
      </div>

      {showFilters && (
        <ExerciseFilters
          filters={filters}
          muscleGroups={muscleGroups}
          equipment={equipment}
          onChange={setFilters}
        />
      )}

    

      {isLoading ? (
        <p className="exercise-status">
          Загрузка упражнений...
        </p>
      ) : error ? (
        <p
          className="exercise-status"
          role="alert"
        >
          {error}
        </p>
      ) : (
        <>
          <div className="exercise-count">
            Найдено: {filteredCount}
          </div>

          {items.length > 0 ? (
            <div className="exercise-list">
              {items.map((item) => (
                <ExerciseListItem
                  key={item.exercise.id}
                  item={item}
                  onClick={() =>
                    navigate(
                      getExerciseDetailsRoute(
                        item.exercise.id,
                      ),
                    )
                  }
                />
              ))}
            </div>
          ) : (
            <ExerciseEmptyState
              isFiltered={
                activeCount > 0 || hasFilters
              }
              onCreate={handleCreate}
              onReset={resetFilters}
            />
          )}
        </>
      )}
    </section>
  );
}
