
import type {
  UUID,
} from '../../../entities/base';

import type {
  ExerciseSetup,
} from '../../../entities/exercise/setup';

import type {
  SetupSnapshot,
} from '../../../entities/workout-template/snapshots';

interface ExerciseSetupSelectorProps {
  setups: ExerciseSetup[];
  value: UUID | null;
  savedSnapshot?: SetupSnapshot | null;
  disabled?: boolean;
  onChange: (setupId: UUID | null) => void;
}

export default function ExerciseSetupSelector({
  setups,
  value,
  savedSnapshot,
  disabled = false,
  onChange,
}: ExerciseSetupSelectorProps) {
  const activeSetups = setups.filter(
    setup => !setup.isArchived,
  );

  const selectedSetup = setups.find(
    setup => setup.id === value,
  );

  const hasUnavailableSelection =
    value !== null &&
    (
      !selectedSetup ||
      selectedSetup.isArchived
    );

  const unavailableName =
    savedSnapshot?.name ??
    selectedSetup?.name ??
    'Сохранённая настройка';

  return (
    <label className="template-editor-field">
      <span>Настройка тренажёра</span>

      <select
        value={value ?? ''}
        disabled={disabled}
        onChange={event => {
          const nextId = event.target.value;

          if (nextId === '') {
            onChange(null);
            return;
          }

          if (
            activeSetups.some(
              setup => setup.id === nextId,
            )
          ) {
            onChange(nextId);
          }
        }}
      >
        <option value="">
          Без настройки
        </option>

        {hasUnavailableSelection && (
          <option
            value={value ?? ''}
            disabled
          >
            {unavailableName}
            {' — недоступна'}
          </option>
        )}

        {activeSetups.map(setup => (
          <option
            key={setup.id}
            value={setup.id}
          >
            {setup.name}
            {setup.isDefault
              ? ' — по умолчанию'
              : ''}
          </option>
        ))}
      </select>

      {hasUnavailableSelection && (
        <span className="template-editor-hint">
          Ранее выбранная настройка сохранена
          в шаблоне, но недоступна для нового
          выбора.
        </span>
      )}

      {activeSetups.length === 0 &&
        !hasUnavailableSelection && (
          <span className="template-editor-hint">
            У упражнения нет активных
            настроек тренажёра.
          </span>
        )}
    </label>
  );
}
