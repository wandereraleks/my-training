import type {
  ActualSet,
} from './model';

import type {
  SetContext,
} from '../../features/template-sets/types';

import {
  DistanceMode,
  calculateCardioDistanceM,
  resolveDistanceMode,
} from './cardio-calculation';

import {
  supportsAutoDistance,
} from './cardio-availability';

export function initializeCardioDistance(
  set: ActualSet,
  context: SetContext,
  previous?: ActualSet,
  hasExplicitDistance = false,
): ActualSet {
  if (
    !supportsAutoDistance(
      context,
      set.intervalPhase,
    )
  ) {
    return set;
  }

  const mode = hasExplicitDistance
    ? DistanceMode.MANUAL
    : previous
      ? resolveDistanceMode(
          previous.distanceMode,
          previous.actualDistanceM,
        )
      : DistanceMode.AUTO;

  return {
    ...set,
    distanceMode: mode,
    actualDistanceM:
      mode === DistanceMode.AUTO
        ? calculateCardioDistanceM(
            set.actualDurationSec,
            set.actualSpeedKmh,
          )
        : set.actualDistanceM,
  };
}
