
import {
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';

import type {
  SetupParameter,
} from '../../../entities/exercise/setup';

import {
  createId,
} from '../../../shared/lib/entity';

interface SetupParameterEditorProps {
  value: SetupParameter[];
  onChange: (
    parameters: SetupParameter[],
  ) => void;
  disabled?: boolean;
}

export default function SetupParameterEditor({
  value,
  onChange,
  disabled = false,
}: SetupParameterEditorProps) {
  function commit(
    parameters: SetupParameter[],
  ) {
    onChange(
      parameters.map(
        (parameter, index) => ({
          ...parameter,
          sortOrder: index,
        }),
      ),
    );
  }

  function addParameter() {
    commit([
      ...value,
      {
        id: createId(),
        name: '',
        value: '',
        unit: null,
        sortOrder: value.length,
      },
    ]);
  }

  function updateParameter(
    id: string,
    patch: Partial<
      Pick<
        SetupParameter,
        'name' | 'value' | 'unit'
      >
    >,
  ) {
    commit(
      value.map((parameter) =>
        parameter.id === id
          ? { ...parameter, ...patch }
          : parameter,
      ),
    );
  }

  function removeParameter(id: string) {
    commit(
      value.filter(
        (parameter) => parameter.id !== id,
      ),
    );
  }

  function moveParameter(
    index: number,
    direction: -1 | 1,
  ) {
    const target = index + direction;

    if (
      target < 0 ||
      target >= value.length
    ) {
      return;
    }

    const updated = [...value];

    [updated[index], updated[target]] = [
      updated[target],
      updated[index],
    ];

    commit(updated);
  }

  return (
    <div className="setup-parameter-editor">
      {value.length === 0 && (
        <p className="setup-muted">
          Индивидуальные параметры
          пока не добавлены.
        </p>
      )}

      {value.map((parameter, index) => (
        <div
          key={parameter.id}
          className="setup-parameter-card"
        >
          <div className="setup-parameter-header">
            <strong>
              Параметр {index + 1}
            </strong>

            <div className="setup-parameter-actions">
              <button
                type="button"
                className="setup-icon-button"
                aria-label="Переместить выше"
                disabled={disabled || index === 0}
                onClick={() =>
                  moveParameter(index, -1)
                }
              >
                <ChevronUp size={18} />
              </button>

              <button
                type="button"
                className="setup-icon-button"
                aria-label="Переместить ниже"
                disabled={
                  disabled ||
                  index === value.length - 1
                }
                onClick={() =>
                  moveParameter(index, 1)
                }
              >
                <ChevronDown size={18} />
              </button>

              <button
                type="button"
                className="setup-icon-button danger"
                aria-label="Удалить параметр"
                disabled={disabled}
                onClick={() =>
                  removeParameter(parameter.id)
                }
              >
                <Trash2 size={18} />
              </button>
            </div>
          </div>

          <label className="setup-field">
            <span>Название параметра *</span>

            <input
              type="text"
              value={parameter.name}
              placeholder="Высота сиденья"
              disabled={disabled}
              onChange={(event) =>
                updateParameter(
                  parameter.id,
                  {
                    name: event.target.value,
                  },
                )
              }
            />
          </label>

          <div className="setup-fields-grid">
            <label className="setup-field">
              <span>Значение *</span>

              <input
                type="text"
                value={parameter.value}
                placeholder="4"
                disabled={disabled}
                onChange={(event) =>
                  updateParameter(
                    parameter.id,
                    {
                      value: event.target.value,
                    },
                  )
                }
              />
            </label>

            <label className="setup-field">
              <span>Ед. измерения</span>

              <input
                type="text"
                value={parameter.unit ?? ''}
                placeholder="см, кг, °"
                disabled={disabled}
                onChange={(event) =>
                  updateParameter(
                    parameter.id,
                    {
                      unit:
                        event.target.value ||
                        null,
                    },
                  )
                }
              />
            </label>
          </div>
        </div>
      ))}

      <button
        type="button"
        className="setup-secondary-button"
        disabled={disabled}
        onClick={addParameter}
      >
        <Plus size={18} />
        Добавить параметр
      </button>
    </div>
  );
}
