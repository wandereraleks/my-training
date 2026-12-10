
import type {
  TemplateSetInput,
} from '../../../entities/workout-template/inputs';

import {
  ExerciseSide,
  IntervalPhase,
  SetType,
} from '../../../entities/workout-template/types';

import type { SetContext } from '../types';

import {
  createSetDrafts,
  formatRepetitions,
  getWeightSummary,
} from '../set.utils';

import '../template-sets.css';

type Props = {
  sets: TemplateSetInput[];
  context: SetContext;
};

function formatNumber(value: number): string {
  return new Intl.NumberFormat('ru-RU', {
    maximumFractionDigits: 3,
  }).format(value);
}

function formatDuration(value: number): string {
  const minutes = Math.floor(value / 60);
  const seconds = value % 60;

  return [
    minutes > 0 ? `${minutes} мин.` : '',
    seconds > 0 ? `${seconds} сек.` : '',
  ].filter(Boolean).join(' ') || '0 сек.';
}

function SetValues({
  set,
  context,
}: {
  set: TemplateSetInput;
  context: SetContext;
}) {
  const values: string[] = [];

  if (set.plannedWeightKg !== null) {
    const weight = getWeightSummary(
      set,
      context,
    );

    values.push(weight.label);

    if (
      weight.kind === 'PER_HAND' &&
      weight.totalKg !== null
    ) {
      values.push(
        `Всего ${formatNumber(weight.totalKg)} кг`,
      );
    }

    if (weight.kind === 'PER_SIDE') {
      values.push(
        `${formatNumber(set.plannedWeightKg)} кг/сторона`,
      );

      if (weight.barWeightKg === null) {
        values.push('Вес грифа неизвестен');
      }
    }
  }

  if (
    set.repsMin !== null &&
    set.repsMax !== null
  ) {
    values.push(
      `${formatRepetitions(set)} повт.`,
    );
  }

  if (set.durationSec !== null) {
    values.push(
      formatDuration(set.durationSec),
    );
  }

  if (set.distanceM !== null) {
    values.push(
      set.distanceM < 1000
        ? `${formatNumber(set.distanceM)} м`
        : `${formatNumber(set.distanceM / 1000)} км`,
    );
  }

  if (set.speedKmh !== null) {
    values.push(
      `${formatNumber(set.speedKmh)} км/ч`,
    );
  }

  if (set.inclinePct !== null) {
    values.push(
      `Наклон ${formatNumber(set.inclinePct)}%`,
    );
  }

  return (
    <div className="planned-set-values">
      <strong>
        {values.length > 0
          ? values.join(' · ')
          : 'Параметры не заданы'}
      </strong>

      <span className="set-field-hint">
        {set.restOverrideSec === null
          ? 'Отдых по общим правилам'
          : set.restOverrideSec === 0
            ? 'Без отдыха'
            : `Отдых: ${formatDuration(
                set.restOverrideSec,
              )}`}
      </span>
    </div>
  );
}

export default function PlannedSetSummary({
  sets,
  context,
}: Props) {
  if (sets.length === 0) {
    return (
      <span className="set-field-hint">
        Подходы не настроены
      </span>
    );
  }

  const drafts = createSetDrafts(sets);

  const rounds = Array.from(
    new Set(
      drafts.map(
        draft =>
          draft.sets[0]?.roundNumber ?? null,
      ),
    ),
  ).sort(
    (a, b) => (a ?? 0) - (b ?? 0),
  );

  return (
    <div className="planned-set-summary">
      {rounds.map(round => {
        const roundDrafts = drafts.filter(
          draft =>
            (
              draft.sets[0]?.roundNumber ??
              null
            ) === round,
        );

        return (
          <section
            className="planned-set-round"
            key={round ?? 'sequential'}
          >
            {round !== null && (
              <strong className="planned-round-title">
                Раунд {round}
              </strong>
            )}

            {roundDrafts.map((draft, index) => {
              const first = draft.sets[0];

              return (
                <div
                  className="planned-set-row"
                  key={index}
                >
                  <div className="planned-set-heading">
                    <strong>
                      Подход {index + 1}
                    </strong>

                    <span className="set-type-label">
                      {first.setType === SetType.WARMUP
                        ? 'Разминочный'
                        : 'Рабочий'}
                    </span>

                    {first.intervalPhase !== null && (
                      <span className="set-phase-label">
                        {first.intervalPhase ===
                        IntervalPhase.WORK
                          ? 'Работа'
                          : 'Восстановление'}
                      </span>
                    )}
                  </div>

                  {draft.sets.map((set, setIndex) => (
                    <div
                      className="planned-set-side"
                      key={setIndex}
                    >
                      {set.side !== ExerciseSide.BOTH && (
                        <span className="set-field-label">
                          {set.side === ExerciseSide.LEFT
                            ? 'Левая сторона'
                            : 'Правая сторона'}
                        </span>
                      )}

                      <SetValues
                        set={set}
                        context={context}
                      />
                    </div>
                  ))}
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
