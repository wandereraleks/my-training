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

import { useEffect, useId, useRef, useState } from 'react';

import {
  useActualSetSaveContext,
} from '../actual-set-save-context';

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
  const coordinator = useActualSetSaveContext();

  const switchingRef = useRef(false);
  const guardId = useId();
  const modeErrorRef = useRef('');

  useEffect(() => {
    return coordinator?.registerGuard(
      guardId,
      async () => {
        if (modeErrorRef.current) {
          throw new Error(modeErrorRef.current);
        }
      },
    );
  }, [coordinator, guardId]);

  const [isSwitching, setIsSwitching] =
    useState(false);

  const [modeError, setModeError] =
    useState('');

  const mode = resolveDistanceMode(
    set.distanceMode,
    set.actualDistanceM,
  );

  const distance = distanceMToKm(
    set.actualDistanceM,
  );

  async function changeMode(next: DistanceMode) {
    if (
      disabled ||
      switchingRef.current ||
      next === mode
    ) {
      return;
    }

    switchingRef.current = true;
    setIsSwitching(true);
    modeErrorRef.current = '';
    setModeError('');

    try {
      const operation = async () => {
        await coordinator?.flushFields();

        await onChange({
          distanceMode: next,
        });
      };

      const pending = operation();

      await (
        coordinator
          ? coordinator.trackOperation(pending)
          : pending
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Не удалось изменить режим дистанции.';

      modeErrorRef.current = message;
      setModeError(message);
    } finally {
      switchingRef.current = false;
      setIsSwitching(false);
    }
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
          disabled={disabled || isSwitching}
          onClick={() =>
            void changeMode(DistanceMode.AUTO)
          }
        >
          Автоматически
        </button>

        <button
          type="button"
          aria-pressed={mode === DistanceMode.MANUAL}
          disabled={disabled || isSwitching}
          onClick={() =>
            void changeMode(DistanceMode.MANUAL)
          }
        >
          Вручную
        </button>
      </div>

      {isSwitching && (
        <span
          className="actual-set-saving"
          role="status"
        >
          Изменение режима…
        </span>
      )}

      {modeError && (
        <span
          className="actual-set-error"
          role="alert"
        >
          {modeError}
        </span>
      )}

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
            disabled={disabled || isSwitching}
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
