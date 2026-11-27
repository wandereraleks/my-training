
export const ROUTES = {
  CALENDAR: '/',
  WORKOUT: '/workout',
  EXERCISES: '/exercises',
  EXERCISE_CREATE: '/exercises/new',
  EXERCISE_EDIT: '/exercises/:exerciseId/edit',
  EXERCISE_DETAILS: '/exercises/:exerciseId',
  TEMPLATES: '/templates',
  PROGRESS: '/progress',
  SETTINGS: '/settings',
} as const;

export function getExerciseEditRoute(
  exerciseId: string,
): string {
  return `/exercises/${encodeURIComponent(exerciseId)}/edit`;
}

export function getExerciseDetailsRoute(
  exerciseId: string,
): string {
  return `/exercises/${encodeURIComponent(exerciseId)}`;
}
