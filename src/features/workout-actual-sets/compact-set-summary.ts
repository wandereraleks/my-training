import type {
  ActualSet,
  PlannedSet,
} from '../../entities/workout/model';

import type {
  SetContext,
} from '../template-sets/types';

import {
  getActualSetFieldVisibility,
} from '../../entities/workout/actual-set-fields';

function formatNumber(value: number): string {
  return String(value).replace('.', ',');
}

function formatDuration(value: number): string {
  const minutes = Math.floor(value / 60);
  const seconds = value % 60;

  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function formatWeight(
  value: number,
  count: number | null,
  context: SetContext,
): string {
  const weight = `${formatNumber(value)} кг`;

  if (context.exercise.loadType === 'ASSISTED') {
    return `${weight} противовес`;
  }

  if (context.exercise.weightMode === 'PER_HAND') {
    return count !== null
      ? `${count} × ${weight}`
      : `${weight}/гантель`;
  }

  if (context.exercise.weightMode === 'PER_SIDE') {
    return `${weight}/сторона`;
  }

  return weight;
}

export function formatPlannedSet(
  set: PlannedSet,
  context: SetContext,
): string {
  const parts: string[] = [];

  const visibility = getActualSetFieldVisibility(
    context,
    set.intervalPhase,
  );

  if (
    visibility.actualWeightKg &&
    set.plannedWeightKg !== null
  ) {
    parts.push(
      formatWeight(
        set.plannedWeightKg,
        set.weightUnitCount,
        context,
      ),
    );
  }

  if (
    visibility.actualReps &&
    set.repsMin !== null
  ) {
    const reps =
      set.repsMax !== null &&
      set.repsMax !== set.repsMin
        ? `${set.repsMin}–${set.repsMax}`
        : String(set.repsMin);

    parts.push(`${reps} повт.`);
  }

  if (
    visibility.actualDurationSec &&
    set.durationSec !== null
  ) {
    parts.push(formatDuration(set.durationSec));
  }

  if (
    visibility.actualDistanceM &&
    set.distanceM !== null
  ) {
    parts.push(
      `${formatNumber(set.distanceM / 1000)} км`,
    );
  }

  if (
    visibility.actualSpeedKmh &&
    set.speedKmh !== null
  ) {
    parts.push(
      `${formatNumber(set.speedKmh)} км/ч`,
    );
  }

  if (
    visibility.actualInclinePct &&
    set.inclinePct !== null
  ) {
    parts.push(
      `наклон ${formatNumber(set.inclinePct)}%`,
    );
  }

  return parts.join(' · ') || 'Не задан';
}

export function formatActualSet(
  set: ActualSet,
  context: SetContext,
): string {
  const parts: string[] = [];

  const visibility = getActualSetFieldVisibility(
    context,
    set.intervalPhase,
  );

  if (
    visibility.actualWeightKg &&
    set.actualWeightKg !== null
  ) {
    parts.push(
      formatWeight(
        set.actualWeightKg,
        set.weightUnitCount,
        context,
      ),
    );
  }

  if (
    visibility.actualReps &&
    set.actualReps !== null
  ) {
    parts.push(`${set.actualReps} повт.`);
  }

  if (
    visibility.actualDurationSec &&
    set.actualDurationSec !== null
  ) {
    parts.push(
      formatDuration(set.actualDurationSec),
    );
  }

  if (
    visibility.actualDistanceM &&
    set.actualDistanceM !== null
  ) {
    parts.push(
      `${formatNumber(set.actualDistanceM / 1000)} км`,
    );
  }

  if (
    visibility.actualSpeedKmh &&
    set.actualSpeedKmh !== null
  ) {
    parts.push(
      `${formatNumber(set.actualSpeedKmh)} км/ч`,
    );
  }

  if (
    visibility.actualInclinePct &&
    set.actualInclinePct !== null
  ) {
    parts.push(
      `наклон ${formatNumber(set.actualInclinePct)}%`,
    );
  }

  return parts.join(' · ') || 'Нет результата';
}
