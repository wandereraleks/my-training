import type { ActualSet } from './model';

import type {
  UpdateActualSetInput,
} from './inputs';

import {
  DistanceMode,
  calculateCardioDistanceM,
  resolveDistanceMode,
} from './cardio-calculation';

export function resolveCardioUpdate(
  set: ActualSet,
  input: UpdateActualSetInput,
  supportsAutoDistance: boolean,
): UpdateActualSetInput {
  const {
    distanceMode: requestedMode,
    ...values
  } = input;

  if (
    requestedMode !== undefined &&
    requestedMode !== DistanceMode.AUTO &&
    requestedMode !== DistanceMode.MANUAL
  ) {
    throw new Error(
      'Некорректный режим расчёта дистанции.',
    );
  }

  if (!supportsAutoDistance) {
    if (requestedMode !== undefined) {
      throw new Error(
        'Автоматический расчёт дистанции недоступен.',
      );
    }

    return values;
  }

  const hasManualDistance =
    values.actualDistanceM !== undefined;

  const mode =
    requestedMode ??
    (hasManualDistance
      ? DistanceMode.MANUAL
      : resolveDistanceMode(
          set.distanceMode,
          set.actualDistanceM,
        ));

  const durationSec =
    values.actualDurationSec !== undefined
      ? values.actualDurationSec
      : set.actualDurationSec;

  const speedKmh =
    values.actualSpeedKmh !== undefined
      ? values.actualSpeedKmh
      : set.actualSpeedKmh;

  const result: UpdateActualSetInput = {
    ...values,
    distanceMode: mode,
  };

  if (mode === DistanceMode.AUTO) {
    result.actualDistanceM =
      calculateCardioDistanceM(
        durationSec,
        speedKmh,
      );
  }

  return result;
}
