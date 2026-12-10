import type {
  ActualSet,
} from '../../../entities/workout/model';

import type {
  UpdateActualSetInput,
} from '../../../entities/workout/inputs';

import {
  DistanceMode,
  resolveDistanceMode,
  distanceMToKm,
} from '../../../entities/workout/cardio-calculation';

import ActualDistanceInput from './ActualDistanceInput';

interface Props {
  set: ActualSet;
  disabled?: boolean;
  onChange: (
    input: UpdateActualSetInput,
  ) => Promise<void>;
}

export default function CardioDistanceField({
  set,
  disabled = false,
  onChange,
}: Props) {
  const mode = resolveDistanceMode(
    set.distanceMode,
    set.actualDistanceM,
  );

  const distance = distanceMToKm(
    set.actualDistanceM,
  );

  function changeMode(next: DistanceMode) {
    if (disabled || next === mode) {
      return;
    }

    void onChange({
      distanceMode: next,
    }).catch(() => {
      // Ошибка отображается в ActualSetList.
    });
  }

  return (
    <div className="cardio-distance-field">
      <span className="actual-set-section-label">
        Режим расчёта дистанции
      </span>

      <div
        className="cardio-distance-modes"
        role="group"
        aria-label="Режим расчёта дистанции"
      >
        <button
          type="button"
          aria-pressed={mode === DistanceMode.AUTO}
          disabled={disabled}
          onClick={() =>
            changeMode(DistanceMode.AUTO)
          }
        >
          Автоматически
        </button>

        <button
          type="button"
          aria-pressed={mode === DistanceMode.MANUAL}
          disabled={disabled}
          onClick={() =>
            changeMode(DistanceMode.MANUAL)
          }
        >
          Вручную
        </button>
      </div>

      {mode === DistanceMode.AUTO ? (
        <div className="cardio-distance-result">
          <span className="actual-set-meta">
            Расчётная дистанция
          </span>

          <strong>
            {distance === null
              ? '—'
              : `${distance.toLocaleString(
                  'ru-RU',
                  {
                    maximumFractionDigits: 3,
                  },
                )} км`}
          </strong>

          <span className="actual-set-meta">
            {distance === null
              ? 'Укажите длительность и скорость'
              : 'Рассчитано автоматически'}
          </span>
        </div>
      ) : (
        <>
          <ActualDistanceInput
            value={set.actualDistanceM}
            disabled={disabled}
            onChange={value =>
              onChange({
                actualDistanceM: value,
                distanceMode: DistanceMode.MANUAL,
              })
            }
          />

          <span className="actual-set-meta">
            Дистанция не пересчитывается
            автоматически.
          </span>
        </>
      )}
    </div>
  );
}
