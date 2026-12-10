export const DistanceMode = {
  AUTO: 'AUTO',
  MANUAL: 'MANUAL',
} as const;

export type DistanceMode =
  typeof DistanceMode[keyof typeof DistanceMode];

export function calculateCardioDistanceM(
  durationSec: number | null,
  speedKmh: number | null,
): number | null {
  if (
    durationSec === null ||
    speedKmh === null ||
    !Number.isFinite(durationSec) ||
    !Number.isFinite(speedKmh) ||
    durationSec < 0 ||
    speedKmh < 0
  ) {
    return null;
  }

  return Math.round(
    durationSec * speedKmh / 3.6,
  );
}

export function resolveDistanceMode(
  mode: DistanceMode | undefined,
  distanceM: number | null,
): DistanceMode {
  if (mode !== undefined) {
    return mode;
  }

  return distanceM === null
    ? DistanceMode.AUTO
    : DistanceMode.MANUAL;
}

export function distanceMToKm(
  distanceM: number | null,
): number | null {
  return distanceM === null
    ? null
    : distanceM / 1000;
}

export function distanceKmToM(
  distanceKm: number | null,
): number | null {
  return distanceKm === null
    ? null
    : Math.round(distanceKm * 1000);
}
