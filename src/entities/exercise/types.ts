
export const ActivityType = {
  STRENGTH: 'STRENGTH',
  CARDIO: 'CARDIO',
  STRETCHING: 'STRETCHING',
  MOBILITY: 'MOBILITY',
  WARMUP: 'WARMUP',
} as const;

export type ActivityType =
  (typeof ActivityType)[keyof typeof ActivityType];

export const LoadType = {
  EXTERNAL_WEIGHT: 'EXTERNAL_WEIGHT',
  BODYWEIGHT: 'BODYWEIGHT',
  ASSISTED: 'ASSISTED',
  TIME: 'TIME',
  DISTANCE: 'DISTANCE',
  NONE: 'NONE',
} as const;

export type LoadType =
  (typeof LoadType)[keyof typeof LoadType];

export const WeightMode = {
  TOTAL: 'TOTAL',
  PER_HAND: 'PER_HAND',
  PER_SIDE: 'PER_SIDE',
  STACK: 'STACK',
} as const;

export type WeightMode =
  (typeof WeightMode)[keyof typeof WeightMode];

export const MuscleRole = {
  PRIMARY: 'PRIMARY',
  SECONDARY: 'SECONDARY',
} as const;

export type MuscleRole =
  (typeof MuscleRole)[keyof typeof MuscleRole];


export const MediaType = {
  IMAGE: 'IMAGE',
  VIDEO: 'VIDEO',
} as const;

export type MediaType =
  (typeof MediaType)[keyof typeof MediaType];

export const MediaSourceType = {
  LOCAL: 'LOCAL',
  EXTERNAL: 'EXTERNAL',
} as const;

export type MediaSourceType =
  (typeof MediaSourceType)[keyof typeof MediaSourceType];
