
import { useState } from 'react';

import {
  Pencil,
  Star,
  Archive,
  ChevronDown,
  ChevronUp,
  Settings2,
} from 'lucide-react';

import type {
  ExerciseSetup,
} from '../../../entities/exercise/setup';
import ExerciseSetupActions from './ExerciseSetupActions';
interface ExerciseSetupCardProps {
  setup: ExerciseSetup;
  equipmentName?: string;
  disabled?: boolean;

  onEdit: () => void;
  onCopy: () => void;
  onSetDefault: () => void;
  onArchive: () => void;
  onRestore: () => void;
}

export default function ExerciseSetupCard({
  setup,
  equipmentName,
  disabled = false,
  onEdit,
  onCopy,
  onSetDefault,
  onArchive,
  onRestore,
}: ExerciseSetupCardProps) {
  const [expanded, setExpanded] =
    useState(true);

  const parameters =
    [...setup.parameters].sort(
      (a, b) => a.sortOrder - b.sortOrder,
    );

  const manufacturerAndModel = [
    setup.manufacturer,
    setup.model,
  ]
    .filter(Boolean)
    .join(' ');

  const hasDetails =
    parameters.length > 0 ||
    setup.barWeightKg !== null ||
    Boolean(setup.instructions) ||
    Boolean(setup.notes);

  return (
    <article className="setup-view-card">
      <div className="setup-view-header">
        <div className="setup-view-title">
          <h3>{setup.name}</h3>

          {manufacturerAndModel && (
            <p className="setup-muted">
              {manufacturerAndModel}
            </p>
          )}

          {equipmentName && (
            <p className="setup-muted">
              {equipmentName}
            </p>
          )}
        </div>

        <div className="setup-card-actions">
  <button
    type="button"
    className="setup-icon-button"
    aria-label="Редактировать настройку"
    disabled={disabled}
    onClick={onEdit}
  >
    <Pencil size={20} />
  </button>

  <ExerciseSetupActions
    setup={setup}
    disabled={disabled}
    onCopy={onCopy}
    onSetDefault={onSetDefault}
    onArchive={onArchive}
    onRestore={onRestore}
  />
</div>
      </div>

      {setup.isDefault && !setup.isArchived && (
        <div className="setup-default-label">
          <Star size={15} />
          По умолчанию
        </div>
      )}

      {setup.isArchived && (
        <div className="setup-archive-label">
          <Archive size={15} />
          В архиве
        </div>
      )}

      <button
        type="button"
        className="setup-expand-button"
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        <Settings2 size={18} />

        <span>Параметры и инструкции</span>

        {expanded
          ? <ChevronUp size={18} />
          : <ChevronDown size={18} />}
      </button>

      {expanded && (
        <div className="setup-view-content">
          {parameters.length > 0 && (
            <div className="setup-view-parameters">
              {parameters.map((parameter) => (
                <div
                  key={parameter.id}
                  className="setup-value-row"
                >
                  <span>{parameter.name}</span>

                  <strong>
                    {parameter.value}
                    {parameter.unit
                      ? ` ${parameter.unit}`
                      : ''}
                  </strong>
                </div>
              ))}
            </div>
          )}

          {setup.barWeightKg !== null && (
            <div className="setup-value-row">
              <span>Вес грифа без дисков</span>

              <strong>
                {setup.barWeightKg} кг
              </strong>
            </div>
          )}

          {setup.instructions && (
            <section className="setup-view-text">
              <h4>Инструкция по настройке</h4>

              <p>{setup.instructions}</p>
            </section>
          )}

          {setup.notes && (
            <section className="setup-view-text">
              <h4>Личные комментарии</h4>

              <p>{setup.notes}</p>
            </section>
          )}

          {!hasDetails && (
            <p className="setup-muted">
              Параметры и инструкции
              пока не добавлены.
            </p>
          )}
        </div>
      )}
    </article>
  );
}
