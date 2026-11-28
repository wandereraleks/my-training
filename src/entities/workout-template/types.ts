
export const BlockType = {
  WARMUP: 'WARMUP',
  SEQUENTIAL: 'SEQUENTIAL',
  CIRCUIT: 'CIRCUIT',
  SUPERSET: 'SUPERSET',
  INTERVAL: 'INTERVAL',
  CARDIO: 'CARDIO',
  STRETCHING: 'STRETCHING',
} as const;

export type BlockType =
  (typeof BlockType)[keyof typeof BlockType];


export const SetType = {
  WARMUP: 'WARMUP',
  WORKING: 'WORKING',
} as const;

export type SetType =
  (typeof SetType)[keyof typeof SetType];


export const ExerciseSide = {
  BOTH: 'BOTH',
  LEFT: 'LEFT',
  RIGHT: 'RIGHT',
} as const;

export type ExerciseSide =
  (typeof ExerciseSide)[keyof typeof ExerciseSide];


export const IntervalPhase = {
  WORK: 'WORK',
  RECOVERY: 'RECOVERY',
} as const;

export type IntervalPhase =
  (typeof IntervalPhase)[keyof typeof IntervalPhase];
