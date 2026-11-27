
import {
  useState,
  type FormEvent,
} from 'react';

import {
  ClipboardList,
  Accessibility,
  Dumbbell,
  BookOpen,
  Timer,
  Save,
  Archive,
  ArchiveRestore,
} from 'lucide-react';

import type {
  UUID,
} from '../../../entities/base';

import type {
  CreateExerciseInput,
  MuscleGroup,
  Equipment,
} from '../../../entities/exercise/model';

import {
  ActivityType,
  LoadType,
  WeightMode,
} from '../../../entities/exercise/types';

import type {
  MuscleAssignment,
} from '../../../db/repositories/exercise-relations.repository';

import type {
  SaveExerciseInput,
  ExerciseEditorData,
} from '../types';

import {
  DEFAULT_EXERCISE_VALUES,
  ACTIVITY_OPTIONS,
  LOAD_OPTIONS,
  WEIGHT_MODE_OPTIONS,
  REST_PRESETS,
} from '../form.config';

import FormSection from './FormSection';
import MuscleSelector from './MuscleSelector';
import EquipmentSelector from './EquipmentSelector';

import '../exercise-form.css';

interface ExerciseFormProps {
  initialData?: ExerciseEditorData;
  muscleGroups: MuscleGroup[];
  equipment: Equipment[];
  onSave: (
    input: SaveExerciseInput,
  ) => Promise<void>;
  onCancel: () => void;
  onArchive?: () => Promise<void>;
  onRestore?: () => Promise<void>;
}

export default function ExerciseForm({
  initialData,
  muscleGroups,
  equipment,
  onSave,
  onCancel,
  onArchive,
  onRestore,
}: ExerciseFormProps) {
  const [exercise, setExercise] =
    useState<CreateExerciseInput>(
      initialData?.exercise ??
      { ...DEFAULT_EXERCISE_VALUES },
    );

  const [muscles, setMuscles] =
    useState<MuscleAssignment[]>(
      initialData?.muscles ?? [],
    );

  const [equipmentIds, setEquipmentIds] =
    useState<UUID[]>(
      initialData?.equipmentIds ?? [],
    );

  const [rest, setRest] = useState(
    String(exercise.defaultRestSec ?? 60),
  );

  const [increment, setIncrement] = useState(
    exercise.weightIncrementKg?.toString() ?? '',
  );

  const [isSaving, setIsSaving] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const isEditing = initialData !== undefined;

  const hasWeight =
    exercise.loadType === LoadType.EXTERNAL_WEIGHT ||
    exercise.loadType === LoadType.ASSISTED;

  const canProgress =
    exercise.loadType === LoadType.EXTERNAL_WEIGHT;

  function updateExercise(
    patch: Partial<CreateExerciseInput>,
  ) {
    setExercise((previous) => ({
      ...previous,
      ...patch,
    }));
  }

  function changeActivityType(
    activityType: ActivityType,
  ) {
    const isStrength =
      activityType === ActivityType.STRENGTH;

    updateExercise({
      activityType,
      loadType: isStrength
        ? LoadType.EXTERNAL_WEIGHT
        : LoadType.TIME,
      weightMode: isStrength
        ? WeightMode.TOTAL
        : null,
      progressionEnabled: false,
    });
  }

  function changeLoadType(loadType: LoadType) {
    const supportsWeight =
      loadType === LoadType.EXTERNAL_WEIGHT ||
      loadType === LoadType.ASSISTED;

    updateExercise({
      loadType,
      weightMode: supportsWeight
        ? exercise.weightMode ?? WeightMode.TOTAL
        : null,
      progressionEnabled:
        loadType === LoadType.EXTERNAL_WEIGHT
          ? exercise.progressionEnabled
          : false,
    });
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (isSaving) {
      return;
    }

    setError(null);

    const restValue = Number(rest);

    if (
      rest.trim() === '' ||
      !Number.isInteger(restValue) ||
      restValue < 0
    ) {
      setError(
        'Укажи корректное время отдыха',
      );
      return;
    }

    const incrementValue =
      canProgress && increment.trim() !== ''
        ? Number(increment)
        : null;

    if (
      incrementValue !== null &&
      (
        !Number.isFinite(incrementValue) ||
        incrementValue <= 0
      )
    ) {
      setError(
        'Шаг увеличения веса должен быть больше нуля',
      );
      return;
    }

    if (
      canProgress &&
      exercise.progressionEnabled &&
      incrementValue === null
    ) {
      setError(
        'Укажи шаг увеличения веса',
      );
      return;
    }

    setIsSaving(true);

    try {
      await onSave({
        exercise: {
          ...exercise,
          defaultRestSec: restValue,
          weightIncrementKg: incrementValue,
        },
        muscles,
        equipmentIds,
      });
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Не удалось сохранить упражнение',
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleArchiveAction() {
    const isArchived =
      initialData?.exercise.isArchived;

    const action = isArchived
      ? onRestore
      : onArchive;

    if (!action || isSaving) {
      return;
    }

    if (
      !isArchived &&
      !window.confirm(
        'Переместить упражнение в архив?',
      )
    ) {
      return;
    }

    setError(null);
    setIsSaving(true);

    try {
      await action();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Не удалось выполнить операцию',
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form
      className="exercise-form"
      onSubmit={handleSubmit}
      noValidate
    >
      <h1>
        {isEditing
          ? 'Редактирование упражнения'
          : 'Новое упражнение'}
      </h1>

      <fieldset
        className="exercise-form-fields"
        disabled={isSaving}
      >
        <FormSection
          title="Основная информация"
          icon={<ClipboardList size={20} />}
          defaultOpen
        >
          <label className="form-field">
            <span>Название *</span>

            <input
              type="text"
              required
              placeholder="Название упражнения"
              value={exercise.name}
              onChange={(event) =>
                updateExercise({
                  name: event.target.value,
                })
              }
            />
          </label>

          <label className="form-field">
            <span>Тип активности</span>

            <select
              value={exercise.activityType}
              onChange={(event) =>
                changeActivityType(
                  event.target.value as ActivityType,
                )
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

          <label className="form-field">
            <span>Краткое описание</span>

            <textarea
              rows={3}
              value={exercise.description ?? ''}
              onChange={(event) =>
                updateExercise({
                  description: event.target.value,
                })
              }
            />
          </label>
        </FormSection>

        <FormSection
          title="Мышечные группы"
          icon={<Accessibility size={20} />}
          summary={`Выбрано: ${muscles.length}`}
        >
          <MuscleSelector
            groups={muscleGroups}
            value={muscles}
            onChange={setMuscles}
          />
        </FormSection>

        <FormSection
          title="Оборудование"
          icon={<Dumbbell size={20} />}
          summary={`Выбрано: ${equipmentIds.length}`}
        >
          <EquipmentSelector
            equipment={equipment}
            value={equipmentIds}
            onChange={setEquipmentIds}
          />
        </FormSection>

        <FormSection
          title="Техника выполнения"
          icon={<BookOpen size={20} />}
        >
          <label className="form-field">
            <span>Техника выполнения</span>

            <textarea
              rows={5}
              placeholder="Пошаговая инструкция"
              value={exercise.technique ?? ''}
              onChange={(event) =>
                updateExercise({
                  technique: event.target.value,
                })
              }
            />
          </label>

          <label className="form-field">
            <span>Типичные ошибки</span>

            <textarea
              rows={4}
              value={exercise.commonMistakes ?? ''}
              onChange={(event) =>
                updateExercise({
                  commonMistakes: event.target.value,
                })
              }
            />
          </label>

          <label className="form-field">
            <span>
              Личные заметки и рекомендации тренера
            </span>

            <textarea
              rows={4}
              value={exercise.personalNotes ?? ''}
              onChange={(event) =>
                updateExercise({
                  personalNotes: event.target.value,
                })
              }
            />
          </label>
        </FormSection>

        <FormSection
          title="Нагрузка и отдых"
          icon={<Timer size={20} />}
          summary={`${rest || '—'} сек. отдыха`}
        >
          <label className="form-field">
            <span>Тип нагрузки</span>

            <select
              value={exercise.loadType}
              onChange={(event) =>
                changeLoadType(
                  event.target.value as LoadType,
                )
              }
            >
              {LOAD_OPTIONS.map((option) => (
                <option
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          {hasWeight && (
            <label className="form-field">
              <span>Способ учёта веса</span>

              <select
                value={
                  exercise.weightMode ??
                  WeightMode.TOTAL
                }
                onChange={(event) =>
                  updateExercise({
                    weightMode:
                      event.target.value as WeightMode,
                  })
                }
              >
                {WEIGHT_MODE_OPTIONS.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                  >
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="form-checkbox">
            <input
              type="checkbox"
              checked={exercise.isUnilateral ?? false}
              onChange={(event) =>
                updateExercise({
                  isUnilateral: event.target.checked,
                })
              }
            />

            Раздельный учёт левой и правой стороны
          </label>

          <label className="form-field">
            <span>Отдых между подходами, сек.</span>

            <input
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              value={rest}
              onChange={(event) =>
                setRest(event.target.value)
              }
            />
          </label>

          <div className="rest-presets">
            {REST_PRESETS.map((seconds) => (
              <button
                key={seconds}
                type="button"
                aria-pressed={
                  rest !== '' &&
                  Number(rest) === seconds
                }
                className={
                  'rest-preset' +
                  (
                    rest !== '' &&
                    Number(rest) === seconds
                      ? ' selected'
                      : ''
                  )
                }
                onClick={() =>
                  setRest(String(seconds))
                }
              >
                {seconds} с
              </button>
            ))}
          </div>

          <p className="form-hint">
            Укажи 0, если таймер отдыха не нужен.
          </p>

          {canProgress && (
            <>
              <label className="form-checkbox">
                <input
                  type="checkbox"
                  checked={
                    exercise.progressionEnabled ??
                    false
                  }
                  onChange={(event) =>
                    updateExercise({
                      progressionEnabled:
                        event.target.checked,
                    })
                  }
                />

                Рекомендовать прогрессию нагрузки
              </label>

              {exercise.progressionEnabled && (
                <label className="form-field">
                  <span>
                    Шаг увеличения веса, кг
                  </span>

                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="any"
                    placeholder="Например, 2.5"
                    value={increment}
                    onChange={(event) =>
                      setIncrement(event.target.value)
                    }
                  />
                </label>
              )}
            </>
          )}
        </FormSection>
      </fieldset>

      {error && (
        <div
          className="exercise-form-error"
          role="alert"
        >
          {error}
        </div>
      )}

      <div className="exercise-form-actions">
        <button
          type="submit"
          className="form-save-button"
          disabled={
            isSaving || !exercise.name.trim()
          }
        >
          <Save size={20} />

          {isSaving
            ? 'Выполняется...'
            : isEditing
              ? 'Сохранить изменения'
              : 'Сохранить упражнение'}
        </button>

        <button
          type="button"
          className="form-cancel-button"
          disabled={isSaving}
          onClick={onCancel}
        >
          Отмена
        </button>

        {isEditing &&
          (
            initialData.exercise.isArchived
              ? onRestore
              : onArchive
          ) && (
            <button
              type="button"
              className="form-archive-button"
              disabled={isSaving}
              onClick={handleArchiveAction}
            >
              {initialData.exercise.isArchived
                ? <ArchiveRestore size={18} />
                : <Archive size={18} />
              }

              {initialData.exercise.isArchived
                ? 'Восстановить из архива'
                : 'Архивировать упражнение'}
            </button>
          )}
      </div>
    </form>
  );
}
