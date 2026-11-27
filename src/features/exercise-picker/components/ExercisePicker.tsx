
import {
  useMemo,
  useState,
} from 'react';

import {
  ChevronRight,
  Dumbbell,
  Footprints,
  LoaderCircle,
  PersonStanding,
  Search,
  SearchX,
  X,
} from 'lucide-react';

import {
  ActivityType,
} from '../../../entities/exercise/types';

import type {
  ExercisePickerProps,
} from '../types';

import '../exercise-picker.css';

type ActivityFilter = 'SAME' | 'ALL';

const ACTIVITY_LABELS: Record<
  ActivityType,
  string
> = {
  [ActivityType.STRENGTH]: 'Силовое',
  [ActivityType.CARDIO]: 'Кардио',
  [ActivityType.STRETCHING]: 'Растяжка',
  [ActivityType.MOBILITY]: 'Мобильность',
  [ActivityType.WARMUP]: 'Разминка',
};

function normalizeSearch(
  value: string,
): string {
  return value
    .trim()
    .toLocaleLowerCase('ru')
    .replace(/ё/g, 'е')
    .replace(/\s+/g, ' ');
}

function ActivityIcon({
  activityType,
}: {
  activityType: ActivityType;
}) {
  switch (activityType) {
    case ActivityType.STRENGTH:
      return <Dumbbell size={22} />;

    case ActivityType.CARDIO:
      return <Footprints size={22} />;

    default:
      return <PersonStanding size={22} />;
  }
}

export default function ExercisePicker({
  exercises,
  preferredActivityType,
  title = 'Выбор упражнения',
  isLoading = false,
  error = null,
  disabled = false,
  onSelect,
  onCancel,
}: ExercisePickerProps) {
  const [search, setSearch] =
    useState('');

  const [
    activityFilter,
    setActivityFilter,
  ] = useState<ActivityFilter>(
    preferredActivityType
      ? 'SAME'
      : 'ALL',
  );

  const isBusy =
    disabled || isLoading;

  const activeExercises = useMemo(
    () =>
      exercises.filter(
        (exercise) =>
          !exercise.isArchived,
      ),
    [exercises],
  );

  const filteredExercises = useMemo(
    () => {
      const normalizedSearch =
        normalizeSearch(search);

      const searchWords =
        normalizedSearch
          .split(' ')
          .filter(Boolean);

      return activeExercises
        .filter((exercise) => {
          if (
            activityFilter === 'SAME' &&
            preferredActivityType &&
            exercise.activityType !==
              preferredActivityType
          ) {
            return false;
          }

          const normalizedName =
            normalizeSearch(
              exercise.name,
            );

          return searchWords.every(
            (word) =>
              normalizedName.includes(word),
          );
        })
        .sort((a, b) =>
          a.name.localeCompare(
            b.name,
            'ru',
          ),
        );
    },
    [
      activeExercises,
      activityFilter,
      preferredActivityType,
      search,
    ],
  );

  function resetFilters() {
    setSearch('');
    setActivityFilter('ALL');
  }

  return (
    <section
      className="exercise-picker"
      aria-label={title}
      aria-busy={isLoading}
    >
      <header className="exercise-picker__header">
        <h3>{title}</h3>

        <button
          type="button"
          className="exercise-picker__icon-button"
          aria-label="Закрыть выбор упражнения"
          disabled={disabled}
          onClick={onCancel}
        >
          <X size={22} />
        </button>
      </header>

      <div className="exercise-picker__search">
        <Search
          size={20}
          aria-hidden="true"
        />

        <input
          type="search"
          value={search}
          placeholder="Название упражнения"
          aria-label="Поиск упражнения"
          disabled={isBusy}
          onChange={(event) =>
            setSearch(
              event.target.value,
            )
          }
        />

        {search && (
          <button
            type="button"
            className="exercise-picker__icon-button"
            aria-label="Очистить поиск"
            disabled={isBusy}
            onClick={() =>
              setSearch('')
            }
          >
            <X size={18} />
          </button>
        )}
      </div>

      {preferredActivityType && (
        <div
          className="exercise-picker__filters"
          role="group"
          aria-label="Тип активности"
        >
          <button
            type="button"
            className={
              'exercise-picker__filter' +
              (
                activityFilter === 'SAME'
                  ? ' is-active'
                  : ''
              )
            }
            aria-pressed={
              activityFilter === 'SAME'
            }
            disabled={isBusy}
            onClick={() =>
              setActivityFilter('SAME')
            }
          >
            Тот же тип
          </button>

          <button
            type="button"
            className={
              'exercise-picker__filter' +
              (
                activityFilter === 'ALL'
                  ? ' is-active'
                  : ''
              )
            }
            aria-pressed={
              activityFilter === 'ALL'
            }
            disabled={isBusy}
            onClick={() =>
              setActivityFilter('ALL')
            }
          >
            Все упражнения
          </button>
        </div>
      )}

      {isLoading ? (
        <div
          className="exercise-picker__empty"
          role="status"
        >
          <LoaderCircle
            size={30}
            className="exercise-picker__spinner"
          />

          <p>Загрузка упражнений...</p>
        </div>
      ) : error ? (
        <div
          className="exercise-picker__error"
          role="alert"
        >
          {error}
        </div>
      ) : (
        <>
          <p
            className="exercise-picker__count"
            aria-live="polite"
          >
            Найдено: {filteredExercises.length}
          </p>

          {filteredExercises.length > 0 ? (
            <div className="exercise-picker__list">
              {filteredExercises.map(
                (exercise) => (
                  <button
                    key={exercise.id}
                    type="button"
                    className="exercise-picker__item"
                    disabled={disabled}
                    onClick={() =>
                      onSelect(exercise)
                    }
                  >
                    <span
                      className="exercise-picker__item-icon"
                      aria-hidden="true"
                    >
                      <ActivityIcon
                        activityType={
                          exercise.activityType
                        }
                      />
                    </span>

                    <span className="exercise-picker__item-content">
                      <span className="exercise-picker__item-name">
                        {exercise.name}
                      </span>

                      <span className="exercise-picker__item-type">
                        {
                          ACTIVITY_LABELS[
                            exercise.activityType
                          ]
                        }
                      </span>
                    </span>

                    <ChevronRight
                      size={20}
                      className="exercise-picker__chevron"
                      aria-hidden="true"
                    />
                  </button>
                ),
              )}
            </div>
          ) : (
            <div className="exercise-picker__empty">
              <SearchX size={34} />

              <h4>
                {
                  activeExercises.length === 0
                    ? 'Нет доступных упражнений'
                    : 'Упражнения не найдены'
                }
              </h4>

              <p>
                {
                  activeExercises.length === 0
                    ? 'В библиотеке нет доступных для выбора упражнений.'
                    : 'Попробуй изменить запрос или фильтр.'
                }
              </p>

              {activeExercises.length > 0 && (
                <button
                  type="button"
                  className="exercise-picker__reset"
                  disabled={disabled}
                  onClick={resetFilters}
                >
                  Сбросить фильтры
                </button>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
