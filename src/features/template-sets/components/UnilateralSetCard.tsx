
import {
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

import {
  BlockType,
  SetType,
  IntervalPhase,
} from '../../../entities/workout-template/types';

import type { TemplateSetInput } from '../../../entities/workout-template/inputs';

import type {
  SetContext,
  SetDraft,
} from '../types';

import {
  getPairSides,
  updatePairSetType,
  updatePairIntervalPhase,
} from '../pair.utils';

import {
  formatRepetitions,
  getWeightSummary,
} from '../set.utils';

import {
  getSetFieldVisibility,
} from '../set.config';

import SetTypeSelector from './SetTypeSelector';
import IntervalPhaseSelector from './IntervalPhaseSelector';
import SetCardActions from './SetCardActions';
import UnilateralSetFields from './UnilateralSetFields';

type UnilateralSetCardProps = {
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

function formatNumber(value: number): string {
  return new Intl.NumberFormat('ru-RU', {
    maximumFractionDigits: 3,
  }).format(value);
}

function formatDuration(value: number): string {
  const minutes = Math.floor(value / 60);
  const seconds = value % 60;

  if (minutes === 0) {
    return `${seconds} сек.`;
  }

  return seconds === 0
    ? `${minutes} мин.`
    : `${minutes} мин. ${seconds} сек.`;
}

function formatSideSummary(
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

  return parts.length > 0
    ? parts.join(' · ')
    : 'Параметры не заданы';
}

export default function UnilateralSetCard({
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
}: UnilateralSetCardProps) {
  const { left, right } = getPairSides(draft);

  const isInterval =
    context.blockType === BlockType.INTERVAL;

  return (
    <article className="template-set-card unilateral-set-card">
      <button
        type="button"
        className="set-card-toggle"
        disabled={disabled}
        aria-expanded={isExpanded}
        onClick={onToggle}
      >
        <span className="set-card-heading">
          <strong>
            Подход {number}
          </strong>

          <span className="set-type-label">
            {left.setType === SetType.WARMUP
              ? 'Разминочный'
              : 'Рабочий'}
          </span>

          {isInterval && (
            <span className="set-phase-label">
              {left.intervalPhase === IntervalPhase.WORK
                ? 'Работа'
                : left.intervalPhase === IntervalPhase.RECOVERY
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
        <div className="set-pair-summary">
          <div className="set-side-summary">
            <span>Левая</span>

            <strong>
              {formatSideSummary(left, context)}
            </strong>
          </div>

          <div className="set-side-summary">
            <span>Правая</span>

            <strong>
              {formatSideSummary(right, context)}
            </strong>
          </div>
        </div>
      )}

      {isExpanded && (
        <div className="set-card-editor">
          <SetTypeSelector
            value={left.setType}
            disabled={disabled}
            onChange={value =>
              onChange(
                updatePairSetType(draft, value),
              )
            }
          />

          {isInterval && (
            <IntervalPhaseSelector
              value={left.intervalPhase}
              disabled={disabled}
              onChange={value =>
                onChange(
                  updatePairIntervalPhase(
                    draft,
                    value,
                  ),
                )
              }
            />
          )}

          <UnilateralSetFields
            draft={draft}
            context={context}
            disabled={disabled}
            onChange={onChange}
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
        isPair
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
