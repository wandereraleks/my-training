
import type {
  TemplateExerciseInput,
} from '../../../entities/workout-template/inputs';

import type {
  ExerciseSnapshot,
  SetupSnapshot,
} from '../../../entities/workout-template/snapshots';

import type {
  TemplateExerciseLibraryItem,
} from '../library.types';

import RestInput from
  '../../template-blocks/components/RestInput';

import ExerciseSetupSelector from
  './ExerciseSetupSelector';

interface TemplateExerciseSettingsProps {
  exercise: TemplateExerciseInput;
  libraryItem?: TemplateExerciseLibraryItem;
  savedExerciseSnapshot?: ExerciseSnapshot;
  savedSetupSnapshot?: SetupSnapshot | null;
  disabled?: boolean;
  onChange: (
    exercise: TemplateExerciseInput,
  ) => void;
  onClose: () => void;
}

export default function TemplateExerciseSettings({
  exercise,
  libraryItem,
  savedExerciseSnapshot,
  savedSetupSnapshot,
  disabled = false,
  onChange,
  onClose,
}: TemplateExerciseSettingsProps) {
  const defaultRestSec =
    savedExerciseSnapshot?.defaultRestSec ??
    libraryItem?.exercise.defaultRestSec ??
    null;

  const setups = libraryItem?.setups ?? [];

  return (
    <fieldset
      className="template-exercise-settings"
      disabled={disabled}
    >
      <ExerciseSetupSelector
        setups={setups}
        value={exercise.setupId}
        savedSnapshot={savedSetupSnapshot}
        disabled={disabled}
        onChange={setupId =>
          onChange({
            ...exercise,
            setupId,
          })
        }
      />

      <RestInput
        label="Индивидуальный отдых, сек."
        value={exercise.restOverrideSec}
        onChange={restOverrideSec =>
          onChange({
            ...exercise,
            restOverrideSec,
          })
        }
      />

      {defaultRestSec !== null && (
        <span className="template-editor-hint">
          Базовый отдых упражнения:
          {' '}{defaultRestSec} сек.
          Если индивидуальное значение
          не задано, применяются общие
          правила отдыха.
        </span>
      )}

      <label className="template-editor-field">
        <span>Комментарий к упражнению</span>

        <textarea
          rows={3}
          value={exercise.notes}
          placeholder={
            'Особенности выполнения в этой тренировке'
          }
          onChange={event =>
            onChange({
              ...exercise,
              notes: event.target.value,
            })
          }
        />

        <span className="template-editor-hint">
          Комментарий относится только
          к этому экземпляру упражнения
          в шаблоне.
        </span>
      </label>

      <button
        type="button"
        className="template-primary-button"
        onClick={onClose}
      >
        Готово
      </button>
    </fieldset>
  );
}
