export const WorkoutExerciseStatus = {
  PENDING: 'PENDING',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  PARTIAL: 'PARTIAL',
  SKIPPED: 'SKIPPED',
  EXCLUDED: 'EXCLUDED',
  REPLACED: 'REPLACED',
} as const;

export type WorkoutExerciseStatus =
  (typeof WorkoutExerciseStatus)[keyof typeof WorkoutExerciseStatus];

export const ActualSetStatus = {
  PENDING: 'PENDING',
  COMPLETED: 'COMPLETED',
  SKIPPED: 'SKIPPED',
} as const;

export type ActualSetStatus =
  (typeof ActualSetStatus)[keyof typeof ActualSetStatus];

export const WorkoutExerciseOrigin = {
  TEMPLATE: 'TEMPLATE',
  MANUAL: 'MANUAL',
  REPLACEMENT: 'REPLACEMENT',
} as const;

export type WorkoutExerciseOrigin =
  (typeof WorkoutExerciseOrigin)[keyof typeof WorkoutExerciseOrigin];


export const WorkoutBlockStatus = {
  PENDING: 'PENDING',
  COMPLETED: 'COMPLETED',
  SKIPPED: 'SKIPPED',
} as const;

export type WorkoutBlockStatus =
  typeof WorkoutBlockStatus[
    keyof typeof WorkoutBlockStatus
  ];
