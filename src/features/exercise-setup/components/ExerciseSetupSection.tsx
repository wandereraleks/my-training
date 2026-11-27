
import { useState } from 'react';

import { useLiveQuery } from 'dexie-react-hooks';

import {
  Plus,
  Settings2,
} from 'lucide-react';

import {
  useUser,
} from '../../../app/providers/useUser';

import type {
  UUID,
} from '../../../entities/base';

import type {
  ExerciseSetup,
  CreateExerciseSetupInput,
} from '../../../entities/exercise/setup';

import {
  exerciseSetupRepository,
} from '../../../db/repositories/exercise-setup.repository';

import {
  equipmentRepository,
} from '../../../db/repositories/equipment.repository';

import ExerciseSetupCard
  from './ExerciseSetupCard';

import ExerciseSetupForm
  from './ExerciseSetupForm';

import '../exercise-setup.css';

interface ExerciseSetupSectionProps {
  exerciseId: UUID;
}

type EditorState =
  | { mode: 'CLOSED' }
  | { mode: 'CREATE' }
  | {
      mode: 'EDIT';
      setup: ExerciseSetup;
    };

export default function ExerciseSetupSection({
  exerciseId,
}: ExerciseSetupSectionProps) {
  const { currentUser } = useUser();

  const userId = currentUser.id;

  const [editor, setEditor] =
    useState<EditorState>({
      mode: 'CLOSED',
    });

  const [includeArchived, setIncludeArchived] =
    useState(false);
const [isProcessing, setIsProcessing] =
  useState(false);

const [actionError, setActionError] =
  useState<string | null>(null);

const [actionMessage, setActionMessage] =
  useState<string | null>(null);

  const result = useLiveQuery(
    async () => {
      try {
        const [setups, equipment] =
          await Promise.all([
            exerciseSetupRepository.getAll(
              userId,
              exerciseId,
              {
                includeArchived: true,
              },
            ),

            equipmentRepository.getAll(userId),
          ]);

        return {
          setups,
          equipment,
          error: null,
        };
      } catch (error) {
        console.error(
          'Failed to load exercise setups',
          error,
        );

        return {
          setups: [],
          equipment: [],
          error:
            error instanceof Error
              ? error.message
              : 'Не удалось загрузить настройки',
        };
      }
    },
    [userId, exerciseId],
  );

  function closeEditor() {
    setEditor({
      mode: 'CLOSED',
    });
  }

  function handleCancel() {
    const confirmed = window.confirm(
      'Закрыть редактор? ' +
      'Несохранённые изменения будут потеряны.',
    );

    if (confirmed) {
      closeEditor();
    }
  }

  async function handleSave(
    input: CreateExerciseSetupInput,
  ) {
    if (editor.mode === 'CREATE') {
      await exerciseSetupRepository.create(
        userId,
        input,
      );
    } else if (editor.mode === 'EDIT') {
      const {
        exerciseId: inputExerciseId,
        ...updateInput
      } = input;

      if (inputExerciseId !== exerciseId) {
        throw new Error(
          'Некорректный идентификатор упражнения',
        );
      }

      await exerciseSetupRepository.update(
        userId,
        editor.setup.id,
        updateInput,
      );
    } else {
      throw new Error(
        'Редактор настройки не открыт',
      );
    }

    closeEditor();
  }

async function runAction(
  action: () => Promise<void>,
  successMessage?: string,
) {
  if (isProcessing) {
    return;
  }

  setIsProcessing(true);
  setActionError(null);
  setActionMessage(null);

  try {
    await action();

    if (successMessage) {
      setActionMessage(successMessage);
    }
  } catch (error) {
    setActionError(
      error instanceof Error
        ? error.message
        : 'Не удалось выполнить действие',
    );
  } finally {
    setIsProcessing(false);
  }
}

async function handleCopy(
  setup: ExerciseSetup,
) {
  await runAction(
    async () => {
      const copy =
        await exerciseSetupRepository.copy(
          userId,
          setup.id,
        );

      setEditor({
        mode: 'EDIT',
        setup: copy,
      });
    },
  );
}

async function handleSetDefault(
  setup: ExerciseSetup,
) {
  await runAction(
    async () => {
      await exerciseSetupRepository.setDefault(
        userId,
        setup.id,
      );
    },
    'Настройка установлена по умолчанию',
  );
}

async function handleArchive(
  setup: ExerciseSetup,
) {
  const confirmed = window.confirm(
    `Архивировать настройку «${setup.name}»? ` +
    'Её можно будет восстановить позднее.',
  );

  if (!confirmed) {
    return;
  }

  await runAction(
    async () => {
      await exerciseSetupRepository.archive(
        userId,
        setup.id,
      );
    },
    'Настройка перемещена в архив',
  );
}

async function handleRestore(
  setup: ExerciseSetup,
) {
  await runAction(
    async () => {
      await exerciseSetupRepository.restore(
        userId,
        setup.id,
      );
    },
    'Настройка восстановлена',
  );
}

  if (!result) {
    return (
      <p className="setup-muted">
        Загрузка настроек...
      </p>
    );
  }

  if (result.error) {
    return (
      <p
        className="setup-error"
        role="alert"
      >
        {result.error}
      </p>
    );
  }

  if (editor.mode !== 'CLOSED') {
    return (
      <ExerciseSetupForm
        key={
          editor.mode === 'EDIT'
            ? editor.setup.id
            : 'new'
        }
        exerciseId={exerciseId}
        equipment={result.equipment}
        initialData={
          editor.mode === 'EDIT'
            ? editor.setup
            : undefined
        }
        onSave={handleSave}
        onCancel={handleCancel}
      />
    );
  }

  const visibleSetups =
    result.setups.filter(
      (setup) =>
        includeArchived ||
        !setup.isArchived,
    );

  const archivedCount =
    result.setups.filter(
      (setup) => setup.isArchived,
    ).length;

  const equipmentMap = new Map(
    result.equipment.map((item) => [
      item.id,
      item.name,
    ]),
  );

  return (
    <section className="exercise-setup-section">
      <div className="setup-section-header">
        <h2>Мои настройки</h2>

        <button
          type="button"
          className="setup-icon-button"
          aria-label="Добавить настройку"
          disabled={isProcessing}
          onClick={() =>
            setEditor({
              mode: 'CREATE',
            })
          }
        >
          <Plus size={24} />
        </button>
      </div>
          {actionError && (
  <div
    className="setup-error"
    role="alert"
  >
    {actionError}
  </div>
)}

{actionMessage && (
  <div
    className="setup-success-message"
    role="status"
  >
    <span>{actionMessage}</span>

    <button
      type="button"
      onClick={() =>
        setActionMessage(null)
      }
    >
      Закрыть
    </button>
  </div>
)}
      {archivedCount > 0 && (
        <label className="setup-checkbox">
          <input
            type="checkbox"
            checked={includeArchived}
            onChange={(event) =>
              setIncludeArchived(
                event.target.checked,
              )
            }
          />

          <span>
            Показать архивные ({archivedCount})
          </span>
        </label>
      )}

      {visibleSetups.length === 0 ? (
        <div className="setup-empty-state">
          <Settings2 size={40} />

          <h3>Нет настроек оборудования</h3>

          <p>
            Сохрани индивидуальные параметры
            тренажёра, чтобы не вспоминать их
            перед каждой тренировкой.
          </p>

          <button
            type="button"
            className="setup-primary-button"
            disabled={isProcessing}
            onClick={() =>
              setEditor({
                mode: 'CREATE',
              })
            }
          >
            <Plus size={18} />
            Добавить настройку
          </button>
        </div>
      ) : (
        <div className="setup-view-list">
          
{visibleSetups.map((setup) => (
  <ExerciseSetupCard
    key={setup.id}
    setup={setup}
    disabled={isProcessing}
    equipmentName={
      setup.equipmentId
        ? equipmentMap.get(
            setup.equipmentId,
          )
        : undefined
    }
    onEdit={() => {
      setActionError(null);
      setActionMessage(null);

      setEditor({
        mode: 'EDIT',
        setup,
      });
    }}
    onCopy={() => {
      void handleCopy(setup);
    }}
    onSetDefault={() => {
      void handleSetDefault(setup);
    }}
    onArchive={() => {
      void handleArchive(setup);
    }}
    onRestore={() => {
      void handleRestore(setup);
    }}
  />
))}

        </div>
      )}
    </section>
  );
}
