
import { useState } from 'react';

import type {
  FormEvent,
} from 'react';

import {
  Save,
  Settings2,
  List,
  BookOpen,
  NotebookPen,
  Star,
} from 'lucide-react';

import type {
  UUID,
} from '../../../entities/base';

import type {
  Equipment,
} from '../../../entities/exercise/model';

import type {
  ExerciseSetup,
  SetupParameter,
  CreateExerciseSetupInput,
} from '../../../entities/exercise/setup';

import SetupParameterEditor
  from './SetupParameterEditor';

import '../exercise-setup.css';

interface ExerciseSetupFormProps {
  exerciseId: UUID;

  equipment: Equipment[];

  initialData?: ExerciseSetup;

  onSave: (
    input: CreateExerciseSetupInput,
  ) => Promise<void>;

  onCancel: () => void;
}

export default function ExerciseSetupForm({
  exerciseId,
  equipment,
  initialData,
  onSave,
  onCancel,
}: ExerciseSetupFormProps) {
  const [name, setName] = useState(
    initialData?.name ?? '',
  );

  const [equipmentId, setEquipmentId] =
    useState(
      initialData?.equipmentId ?? '',
    );

  const [manufacturer, setManufacturer] =
    useState(
      initialData?.manufacturer ?? '',
    );

  const [model, setModel] = useState(
    initialData?.model ?? '',
  );

  const [parameters, setParameters] =
    useState<SetupParameter[]>(
      () =>
        [...(initialData?.parameters ?? [])]
          .sort(
            (a, b) =>
              a.sortOrder - b.sortOrder,
          ),
    );

  const [instructions, setInstructions] =
    useState(
      initialData?.instructions ?? '',
    );

  const [notes, setNotes] = useState(
    initialData?.notes ?? '',
  );

  const [barWeight, setBarWeight] =
    useState(
      initialData?.barWeightKg != null
        ? String(initialData.barWeightKg)
        : '',
    );

  const [isDefault, setIsDefault] =
    useState(
      initialData?.isDefault ?? false,
    );

  const [isSaving, setIsSaving] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (isSaving) {
      return;
    }

    setError(null);

    if (!name.trim()) {
      setError('Укажи название настройки');
      return;
    }

    const invalidParameter =
      parameters.findIndex(
        (parameter) =>
          !parameter.name.trim() ||
          !parameter.value.trim(),
      );

    if (invalidParameter !== -1) {
      setError(
        `Заполни название и значение ` +
        `параметра №${invalidParameter + 1}`,
      );

      return;
    }

    const normalizedBarWeight =
      barWeight.trim().replace(',', '.');

    const barWeightKg =
      normalizedBarWeight === ''
        ? null
        : Number(normalizedBarWeight);

    if (
      barWeightKg !== null &&
      (
        !Number.isFinite(barWeightKg) ||
        barWeightKg < 0
      )
    ) {
      setError(
        'Вес грифа должен быть ' +
        'неотрицательным числом',
      );

      return;
    }

    setIsSaving(true);

    try {
      await onSave({
        exerciseId,

        equipmentId:
          equipmentId || null,

        name: name.trim(),

        manufacturer: manufacturer.trim(),

        model: model.trim(),

        parameters: parameters.map(
          (parameter, index) => ({
            ...parameter,
            name: parameter.name.trim(),
            value: parameter.value.trim(),
            unit:
              parameter.unit?.trim() ||
              null,
            sortOrder: index,
          }),
        ),

        instructions: instructions.trim(),

        notes: notes.trim(),

        barWeightKg,

        isDefault:
          initialData?.isArchived
            ? false
            : isDefault,
      });
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Не удалось сохранить настройку',
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form
      className="exercise-setup-form"
      onSubmit={handleSubmit}
      noValidate
    >
      <h1>
        {initialData
          ? 'Редактирование настройки'
          : 'Новая настройка'}
      </h1>

      <fieldset
        className="setup-fieldset"
        disabled={isSaving}
      >
        <section className="setup-form-section">
          <h2>
            <Settings2 size={20} />
            Основная информация
          </h2>

          <label className="setup-field">
            <span>Название настройки *</span>

            <input
              type="text"
              value={name}
              placeholder="Мой тренажёр"
              onChange={(event) =>
                setName(event.target.value)
              }
            />
          </label>

          <label className="setup-field">
            <span>Оборудование</span>

            <select
              value={equipmentId}
              onChange={(event) =>
                setEquipmentId(
                  event.target.value,
                )
              }
            >
              <option value="">
                Не указано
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

          <label className="setup-field">
            <span>Производитель</span>

            <input
              type="text"
              value={manufacturer}
              placeholder="Technogym"
              onChange={(event) =>
                setManufacturer(
                  event.target.value,
                )
              }
            />
          </label>

          <label className="setup-field">
            <span>Модель тренажёра</span>

            <input
              type="text"
              value={model}
              placeholder="Pure Strength Hip Thrust"
              onChange={(event) =>
                setModel(event.target.value)
              }
            />
          </label>

          <label className="setup-field">
            <span>Вес грифа без дисков, кг</span>

            <input
              type="text"
              inputMode="decimal"
              value={barWeight}
              placeholder="Не указано"
              onChange={(event) =>
                setBarWeight(
                  event.target.value,
                )
              }
            />

            <small className="setup-muted">
              Заполняется, если известен
              собственный вес грифа.
            </small>
          </label>
        </section>

        <section className="setup-form-section">
          <h2>
            <List size={20} />
            Индивидуальные параметры
          </h2>

          <SetupParameterEditor
            value={parameters}
            onChange={setParameters}
            disabled={isSaving}
          />
        </section>

        <section className="setup-form-section">
          <h2>
            <BookOpen size={20} />
            Инструкция по настройке
          </h2>

          <label className="setup-field">
            <textarea
              rows={5}
              value={instructions}
              aria-label="Инструкция по настройке"
              placeholder="Как подготовить тренажёр к упражнению"
              onChange={(event) =>
                setInstructions(
                  event.target.value,
                )
              }
            />
          </label>
        </section>

        <section className="setup-form-section">
          <h2>
            <NotebookPen size={20} />
            Личные комментарии
          </h2>

          <label className="setup-field">
            <textarea
              rows={4}
              value={notes}
              aria-label="Личные комментарии"
              placeholder="На что обратить внимание"
              onChange={(event) =>
                setNotes(event.target.value)
              }
            />
          </label>
        </section>

        {!initialData?.isArchived && (
          <section className="setup-form-section">
            <h2>
              <Star size={20} />
              Настройка по умолчанию
            </h2>

            <label className="setup-checkbox">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(event) =>
                  setIsDefault(
                    event.target.checked,
                  )
                }
              />

              <span>
                Использовать по умолчанию
              </span>
            </label>

            <p className="setup-muted">
              При выборе этой настройки
              предыдущая настройка
              по умолчанию будет заменена.
            </p>
          </section>
        )}
      </fieldset>

      {error && (
        <div
          className="setup-error"
          role="alert"
        >
          {error}
        </div>
      )}

      <div className="setup-form-actions">
        <button
          type="submit"
          className="setup-primary-button"
          disabled={
            isSaving || !name.trim()
          }
        >
          <Save size={18} />

          {isSaving
            ? 'Сохранение...'
            : 'Сохранить настройку'}
        </button>

        <button
          type="button"
          className="setup-secondary-button"
          disabled={isSaving}
          onClick={onCancel}
        >
          Отмена
        </button>
      </div>
    </form>
  );
}
