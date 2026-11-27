
export const WorkoutType = {
  FULL_BODY: 'FULL_BODY',
  UPPER_BODY: 'UPPER_BODY',
  LOWER_BODY: 'LOWER_BODY',
  CARDIO: 'CARDIO',
} as const;

export type WorkoutType =
  (typeof WorkoutType)[keyof typeof WorkoutType];

export const WorkoutStatus = {
  PLANNED: 'PLANNED',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  PARTIAL: 'PARTIAL',
} as const;

export type WorkoutStatus =
  (typeof WorkoutStatus)[keyof typeof WorkoutStatus];
