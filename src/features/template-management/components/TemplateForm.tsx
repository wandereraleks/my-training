
import { useRef, useState } from 'react';
import type { FormEvent } from 'react';

import {
  ArrowLeft,
  Check,
  LoaderCircle,
  AlertCircle,
} from 'lucide-react';

import { WorkoutType } from '../../../entities/workout-types';

import type {
  WorkoutTemplateInput,
} from '../../../entities/workout-template/inputs';

import type {
  WorkoutTemplateDetails,
} from '../../../entities/workout-template/read-models';

import {
  WORKOUT_TYPE_LABELS,
} from '../../../pages/templates/types';

import {
  createEmptyTemplateInput,
  toTemplateInput,
} from '../template.mapper';

import {
  createBlockDrafts,
  normalizeBlocks,
} from '../../template-blocks/block.utils';

import type {
  TemplateBlockDraft,
} from '../../template-blocks/types';

import BlockConstructor from
  '../../template-blocks/components/BlockConstructor';

import { useUser } from
  '../../../app/providers/useUser';

import { templateExerciseService } from
  '../../template-exercises/template-exercise.service';

import { assertValidTemplateSets } from
  '../../template-sets/template-set.validation';

interface Props {
  initialDetails?: WorkoutTemplateDetails;
  onSave: (
    input: WorkoutTemplateInput,
    changeReason: string,
  ) => Promise<void>;
  onCancel: () => void;
}

export default function TemplateForm({
  initialDetails,
  onSave,
  onCancel,
}: Props) {
  const { currentUser } = useUser();

  const isEdit = initialDetails !== undefined;

  const [initialInput] = useState<WorkoutTemplateInput>(
    () =>
      initialDetails
        ? toTemplateInput(initialDetails)
        : createEmptyTemplateInput(),
  );

  const [input, setInput] =
    useState<WorkoutTemplateInput>(initialInput);

  const [drafts, setDrafts] =
    useState<TemplateBlockDraft[]>(
      () => createBlockDrafts(initialInput.blocks),
    );

  const [changeReason, setChangeReason] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const savingRef = useRef(false);

  const currentInput: WorkoutTemplateInput = {
    ...input,
    blocks: drafts.map(draft => draft.block),
  };

  const isDirty =
    JSON.stringify(currentInput) !==
      JSON.stringify(initialInput) ||
    changeReason.trim() !== '';

  function handleCancel() {
    if (savingRef.current) return;

    if (
      isDirty &&
      !window.confirm(
        'Выйти без сохранения? Несохранённые изменения будут потеряны.',
      )
    ) {
      return;
    }

    onCancel();
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (savingRef.current) return;

    if (!input.name.trim()) {
      setError('Введите название шаблона');
      return;
    }

    savingRef.current = true;
    setIsSaving(true);
    setError(null);

    try {
      const normalizedInput: WorkoutTemplateInput = {
        ...currentInput,
        name: input.name.trim(),
        description: input.description.trim(),
        blocks: normalizeBlocks(currentInput.blocks),
      };

      const library =
        await templateExerciseService.getLibrary(
          currentUser.id,
        );

      assertValidTemplateSets(
        normalizedInput,
        library.items,
        initialDetails,
      );

      await onSave(
        normalizedInput,
        changeReason.trim(),
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Не удалось сохранить шаблон',
      );
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  }

  return (
    <div className="templates-page">
      <div className="template-editor-header">
        <button
          type="button"
          className="template-icon-button"
          aria-label="Назад"
          disabled={isSaving}
          onClick={handleCancel}
        >
          <ArrowLeft size={22} />
        </button>

        <h1>
          {isEdit ? 'Редактирование' : 'Новый шаблон'}
        </h1>
      </div>

      {initialDetails && (
        <span className="template-item-meta">
          Текущая версия: {initialDetails.version.versionNumber}
        </span>
      )}

      <form
        className="template-editor-form"
        onSubmit={handleSubmit}
        noValidate
      >
        <fieldset
          className="template-editor-fieldset"
          disabled={isSaving}
        >
          <section className="template-editor-section">
            <h2>Основная информация</h2>

            <label className="template-editor-field">
              <span>Название *</span>

              <input
                type="text"
                required
                value={input.name}
                placeholder="Например, Full Body A"
                onChange={event =>
                  setInput(previous => ({
                    ...previous,
                    name: event.target.value,
                  }))
                }
              />
            </label>

            <div className="template-editor-field">
              <span>Тип тренировки</span>

              <div
                className="template-radio-list"
                role="radiogroup"
                aria-label="Тип тренировки"
              >
                {Object.values(WorkoutType).map(type => (
                  <label
                    className="template-radio-option"
                    key={type}
                  >
                    <input
                      type="radio"
                      name="workoutType"
                      value={type}
                      checked={input.workoutType === type}
                      onChange={() =>
                        setInput(previous => ({
                          ...previous,
                          workoutType: type,
                        }))
                      }
                    />

                    {WORKOUT_TYPE_LABELS[type]}
                  </label>
                ))}
              </div>
            </div>

            <label className="template-editor-field">
              <span>Описание</span>

              <textarea
                rows={4}
                value={input.description}
                placeholder="Цель тренировки, особенности, рекомендации"
                onChange={event =>
                  setInput(previous => ({
                    ...previous,
                    description: event.target.value,
                  }))
                }
              />
            </label>
          </section>

          <BlockConstructor
            drafts={drafts}
            initialDetails={initialDetails}
            onChange={setDrafts}
            disabled={isSaving}
          />

          {isEdit && (
            <section className="template-editor-section">
              <label className="template-editor-field">
                <span>Причина изменений</span>

                <textarea
                  rows={2}
                  value={changeReason}
                  placeholder="Необязательно"
                  onChange={event =>
                    setChangeReason(event.target.value)
                  }
                />
              </label>

              <p className="template-editor-hint">
                При изменении содержимого будет создана
                новая версия. Предыдущие версии сохранятся.
              </p>
            </section>
          )}
        </fieldset>

        {error && (
          <div
            className="template-editor-error"
            role="alert"
          >
            <AlertCircle size={20} />
            <span>{error}</span>
          </div>
        )}

        <div className="template-editor-actions">
          <button
            type="submit"
            className="template-primary-button"
            disabled={isSaving || !input.name.trim()}
          >
            {isSaving ? (
              <LoaderCircle
                size={20}
                className="template-spinner"
              />
            ) : (
              <Check size={20} />
            )}

            {isSaving
              ? 'Сохранение...'
              : 'Сохранить шаблон'}
          </button>

          <button
            type="button"
            className="template-secondary-button"
            disabled={isSaving}
            onClick={handleCancel}
          >
            Отмена
          </button>
        </div>
      </form>
    </div>
  );
}
