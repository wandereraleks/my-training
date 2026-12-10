import type {
  SetContext,
} from '../../features/template-sets/types';

import type {
  ActualSet,
} from './model';

import {
  getActualSetFieldVisibility,
} from './actual-set-fields';

export function supportsAutoDistance(
  context: SetContext,
  intervalPhase: ActualSet['intervalPhase'],
): boolean {
  if (
    context.exercise.activityType !== 'CARDIO' ||
    intervalPhase === 'RECOVERY'
  ) {
    return false;
  }

  const visibility = getActualSetFieldVisibility(
    context,
    intervalPhase,
  );

  return (
    visibility.actualDurationSec &&
    visibility.actualSpeedKmh &&
    visibility.actualDistanceM
  );
}
