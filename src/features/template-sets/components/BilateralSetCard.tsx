
import {
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

import {
  BlockType,
  SetType,
  IntervalPhase,
} from '../../../entities/workout-template/types';

import type {
  TemplateSetInput,
} from '../../../entities/workout-template/inputs';

import type {
  SetContext,
  SetDraft,
} from '../types';

import {
  getSetFieldVisibility,
} from '../set.config';

import {
  formatRepetitions,
  getWeightSummary,
} from '../set.utils';

import SetFields from './SetFields';
import SetTypeSelector from './SetTypeSelector';
import IntervalPhaseSelector from './IntervalPhaseSelector';
import SetCardActions from './SetCardActions';

type BilateralSetCardProps = {
  draft: SetDraft;
  context: SetContext;
  number: number;
  isExpanded: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  disabled?: boolean;
  onToggle: () => void;
  onChange: (draft: SetDraft) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDuplicate: () => void;
  onRemove: () => void;
};

function formatNumber(
  value: number,
): string {
  return new Intl.NumberFormat('ru-RU', {
    maximumFractionDigits: 3,
  }).format(value);
}

function formatDuration(
  value: number,
): string {
  const minutes = Math.floor(value / 60);
  const seconds = value % 60;

  return [
    minutes > 0 ? `${minutes} мин.` : '',
    seconds > 0 ? `${seconds} сек.` : '',
  ].filter(Boolean).join(' ');
}

function formatSummary(
  set: TemplateSetInput,
  context: SetContext,
): string {
  const fields = getSetFieldVisibility(context);

  const parts: string[] = [];

  if (fields.weight) {
    parts.push(
      getWeightSummary(set, context).label,
    );
  }

  if (fields.repetitions) {
    const repetitions = formatRepetitions(set);

    parts.push(
      repetitions === '—'
        ? 'Повторения не заданы'
        : `${repetitions} повт.`,
    );
  }

  if (
    fields.duration &&
    set.durationSec !== null
  ) {
    parts.push(
      formatDuration(set.durationSec),
    );
  }

  if (
    fields.distance &&
    set.distanceM !== null
  ) {
    parts.push(
      `${formatNumber(set.distanceM / 1000)} км`,
    );
  }

  if (
    fields.speed &&
    set.speedKmh !== null
  ) {
    parts.push(
      `${formatNumber(set.speedKmh)} км/ч`,
    );
  }

  if (
    fields.incline &&
    set.inclinePct !== null
  ) {
    parts.push(
      `Наклон ${formatNumber(set.inclinePct)}%`,
    );
  }

  return parts.length
    ? parts.join(' · ')
    : 'Параметры не заданы';
}

export default function BilateralSetCard({
  draft,
  context,
  number,
  isExpanded,
  canMoveUp,
  canMoveDown,
  disabled = false,
  onToggle,
  onChange,
  onMoveUp,
  onMoveDown,
  onDuplicate,
  onRemove,
}: BilateralSetCardProps) {
  const set = draft.sets[0];

  const isInterval =
    context.blockType === BlockType.INTERVAL;

  function update(
    patch: Partial<TemplateSetInput>,
  ) {
    onChange({
      ...draft,
      sets: [
        {
          ...set,
          ...patch,
        },
      ],
    });
  }

  return (
    <article className="template-set-card">
      <button
        type="button"
        className="set-card-toggle"
        disabled={disabled}
        aria-expanded={isExpanded}
        onClick={onToggle}
      >
        <span className="set-card-heading">
          <strong>Подход {number}</strong>

          <span className="set-type-label">
            {set.setType === SetType.WARMUP
              ? 'Разминочный'
              : 'Рабочий'}
          </span>

          {isInterval && (
            <span className="set-phase-label">
              {set.intervalPhase === IntervalPhase.WORK
                ? 'Работа'
                : set.intervalPhase === IntervalPhase.RECOVERY
                  ? 'Восстановление'
                  : 'Фаза не задана'}
            </span>
          )}
        </span>

        {isExpanded
          ? <ChevronUp size={18} />
          : <ChevronDown size={18} />}
      </button>

      {!isExpanded && (
        <div className="set-card-summary">
          <strong>
            {formatSummary(set, context)}
          </strong>

          <span className="set-field-hint">
            {set.restOverrideSec === null
              ? 'Отдых наследуется'
              : set.restOverrideSec === 0
                ? 'Без отдыха'
                : `Отдых: ${set.restOverrideSec} сек.`}
          </span>
        </div>
      )}

      {isExpanded && (
        <div className="set-card-editor">
          <SetTypeSelector
            value={set.setType}
            disabled={disabled}
            onChange={value =>
              update({ setType: value })
            }
          />

          {isInterval && (
            <IntervalPhaseSelector
              value={set.intervalPhase}
              disabled={disabled}
              onChange={value =>
                update({ intervalPhase: value })
              }
            />
          )}

          <SetFields
            set={set}
            context={context}
            disabled={disabled}
            onChange={update}
          />

          <button
            type="button"
            className="set-editor-done-button"
            disabled={disabled}
            onClick={onToggle}
          >
            Готово
          </button>
        </div>
      )}

      <SetCardActions
        canMoveUp={canMoveUp}
        canMoveDown={canMoveDown}
        disabled={disabled}
        onMoveUp={onMoveUp}
        onMoveDown={onMoveDown}
        onDuplicate={onDuplicate}
        onRemove={onRemove}
      />
    </article>
  );
}
