import { useState } from 'react';

import type { UUID } from '../../../entities/base';

import type {
  WorkoutExercise,
} from '../../../entities/workout/model';

import type {
  BlockType,
} from '../../../entities/workout-template/types';

import type {
  TemplateExerciseLibraryItem,
} from '../../template-exercises/library.types';

import TemplateExercisePicker from
  '../../template-exercises/components/TemplateExercisePicker';

import ExerciseSetupSelector from
  '../../template-exercises/components/ExerciseSetupSelector';

interface Props {
  items: TemplateExerciseLibraryItem[];
  blockType: BlockType;
  source?: WorkoutExercise;
  isLoading?: boolean;
  error?: string | null;
  disabled?: boolean;
  onConfirm: (
    exerciseId: UUID,
    setupId: UUID | null,
  ) => Promise<void>;
  onCancel: () => void;
}

export default function WorkoutExercisePicker({
  items,
  blockType,
  source,
  isLoading = false,
  error = null,
  disabled = false,
  onConfirm,
  onCancel,
}: Props) {
  const [selected, setSelected] =
    useState<TemplateExerciseLibraryItem | null>(null);

  const [setupId, setSetupId] =
    useState<UUID | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const isBusy = disabled || isSaving;

  const compatibleItems = source
    ? items.filter(item => {
        const exercise = item.exercise;
        const snapshot = source.exerciseSnapshot;

        return (
          exercise.id === source.exerciseId ||
          (
            exercise.activityType === snapshot.activityType &&
            exercise.loadType === snapshot.loadType &&
            exercise.isUnilateral === snapshot.isUnilateral
          )
        );
      })
    : items;

  async function confirm() {
    if (!selected || isBusy) {
      return;
    }

    setIsSaving(true);
    setSaveError('');

    try {
      await onConfirm(
        selected.exercise.id,
        setupId,
      );
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : 'Не удалось сохранить упражнение.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (!selected) {
    return (
      <TemplateExercisePicker
        items={compatibleItems}
        blockType={blockType}
        replacingExerciseId={source?.exerciseId}
        isLoading={isLoading}
        error={error}
        disabled={isBusy}
        onSelect={item => {
          setSelected(item);

          setSetupId(
            item.setups.find(
              setup =>
                setup.isDefault &&
                !setup.isArchived,
            )?.id ?? null,
          );
        }}
        onCancel={onCancel}
      />
    );
  }

  return (
    <section className="workout-exercise-selection">
      <h3>
        {source
          ? 'Замена упражнения'
          : 'Добавление упражнения'}
      </h3>

      {source && (
        <p className="workout-muted">
          Вместо: {source.exerciseSnapshot.name}
        </p>
      )}

      <strong>{selected.exercise.name}</strong>

      <ExerciseSetupSelector
        setups={selected.setups}
        value={setupId}
        disabled={isBusy}
        onChange={setSetupId}
      />

      {source && (
        <p className="workout-muted">
          Исходный план сохранится.
          Вес для нового упражнения
          необходимо указать самостоятельно.
        </p>
      )}

      {saveError && (
        <p className="actual-set-error" role="alert">
          {saveError}
        </p>
      )}

      <button
        type="button"
        className="workout-management-primary"
        disabled={isBusy}
        onClick={() => void confirm()}
      >
        {isSaving
          ? 'Сохранение…'
          : source
            ? 'Заменить'
            : 'Добавить'}
      </button>

      <button
        type="button"
        className="workout-management-secondary"
        disabled={isBusy}
        onClick={() => {
          setSelected(null);
          setSetupId(null);
          setSaveError('');
        }}
      >
        Выбрать другое упражнение
      </button>

      <button
        type="button"
        className="workout-management-secondary"
        disabled={isBusy}
        onClick={onCancel}
      >
        Отмена
      </button>
    </section>
  );
}
