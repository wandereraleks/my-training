
import { useState } from 'react';
import { Repeat } from 'lucide-react';

import type {
  UUID,
} from '../../../entities/base';

import type {
  Exercise,
} from '../../../entities/exercise/model';

import type {
  BlockType,
} from '../../../entities/workout-template/types';

import ExercisePicker from
  '../../exercise-picker/components/ExercisePicker';

import type {
  TemplateExerciseLibraryItem,
} from '../library.types';

import {
  getPreferredActivityType,
} from '../exercise.config';

interface TemplateExercisePickerProps {
  items: TemplateExerciseLibraryItem[];
  blockType: BlockType;
  replacingExerciseId?: UUID;
  isLoading?: boolean;
  error?: string | null;
  disabled?: boolean;
  onSelect: (
    item: TemplateExerciseLibraryItem,
  ) => void;
  onCancel: () => void;
}

export default function TemplateExercisePicker({
  items,
  blockType,
  replacingExerciseId,
  isLoading = false,
  error = null,
  disabled = false,
  onSelect,
  onCancel,
}: TemplateExercisePickerProps) {
  const [showAlternatives, setShowAlternatives] =
    useState(true);

  const activeItems = items.filter(
    item =>
      !item.exercise.isArchived &&
      item.exercise.id !== replacingExerciseId,
  );

  const sourceItem = items.find(
    item =>
      item.exercise.id === replacingExerciseId,
  );

  const alternatives = (
    sourceItem?.alternativeIds ?? []
  ).flatMap(id => {
    const item = activeItems.find(
      candidate => candidate.exercise.id === id,
    );

    return item ? [item] : [];
  });

  const preferredActivityType =
    sourceItem?.exercise.activityType ??
    getPreferredActivityType(blockType);

  function handleSelect(exercise: Exercise) {
    if (disabled) {
      return;
    }

    const item = activeItems.find(
      candidate =>
        candidate.exercise.id === exercise.id,
    );

    if (item) {
      onSelect(item);
    }
  }

  return (
    <div className="template-exercise-picker">
      {replacingExerciseId &&
        alternatives.length > 0 &&
        !isLoading &&
        !error && (
          <section
            className="template-exercise-alternatives"
          >
            <button
              type="button"
              className="template-secondary-button"
              aria-expanded={showAlternatives}
              disabled={disabled}
              onClick={() =>
                setShowAlternatives(
                  current => !current,
                )
              }
            >
              <Repeat size={18} />
              Рекомендуемые альтернативы
              {' '}({alternatives.length})
            </button>

            {showAlternatives && (
              <div
                className="template-alternative-list"
              >
                {alternatives.map(item => (
                  <button
                    key={item.exercise.id}
                    type="button"
                    className="template-alternative-option"
                    disabled={disabled}
                    onClick={() =>
                      handleSelect(item.exercise)
                    }
                  >
                    {item.exercise.name}
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

      <ExercisePicker
        exercises={activeItems.map(
          item => item.exercise,
        )}
        preferredActivityType={
          preferredActivityType
        }
        title={
          replacingExerciseId
            ? 'Заменить упражнение'
            : 'Добавить упражнение'
        }
        isLoading={isLoading}
        error={error}
        disabled={disabled}
        onSelect={handleSelect}
        onCancel={onCancel}
      />
    </div>
  );
}
