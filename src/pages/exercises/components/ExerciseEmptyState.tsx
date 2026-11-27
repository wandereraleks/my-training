
import {
  Dumbbell,
  SearchX,
  Plus,
} from 'lucide-react';

interface ExerciseEmptyStateProps {
  isFiltered: boolean;
  onCreate: () => void;
  onReset: () => void;
}

export default function ExerciseEmptyState({
  isFiltered,
  onCreate,
  onReset,
}: ExerciseEmptyStateProps) {
  return (
    <div className="exercise-empty-state">
      {isFiltered ? (
        <SearchX size={48} />
      ) : (
        <Dumbbell size={48} />
      )}

      <h2>
        {isFiltered
          ? 'Ничего не найдено'
          : 'Библиотека пока пуста'}
      </h2>

      <p>
        {isFiltered
          ? 'Попробуй изменить параметры поиска.'
          : 'Добавь первое упражнение в свою библиотеку.'}
      </p>

      <button
        type="button"
        className="exercise-primary-button"
        onClick={isFiltered ? onReset : onCreate}
      >
        {!isFiltered && <Plus size={18} />}

        {isFiltered
          ? 'Сбросить фильтры'
          : 'Добавить упражнение'}
      </button>
    </div>
  );
}
