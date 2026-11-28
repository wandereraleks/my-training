
import { WorkoutType } from '../../entities/workout-types';

export type TemplateSortOrder = 'NAME_ASC' | 'NAME_DESC';

export interface TemplateLibraryFilters {
  search: string;
  workoutType: WorkoutType | 'ALL';
  includeArchived: boolean;
  sortOrder: TemplateSortOrder;
}

export const DEFAULT_TEMPLATE_FILTERS: TemplateLibraryFilters = {
  search: '',
  workoutType: 'ALL',
  includeArchived: false,
  sortOrder: 'NAME_ASC',
};

export const WORKOUT_TYPE_LABELS: Record<WorkoutType, string> = {
  FULL_BODY: 'Full Body',
  UPPER_BODY: 'Верх тела',
  LOWER_BODY: 'Низ тела',
  CARDIO: 'Кардио',
};

export const TEMPLATE_TYPE_OPTIONS = [
  { value: 'ALL', label: 'Все' },
  { value: WorkoutType.FULL_BODY, label: 'Full Body' },
  { value: WorkoutType.UPPER_BODY, label: 'Верх' },
  { value: WorkoutType.LOWER_BODY, label: 'Низ' },
  { value: WorkoutType.CARDIO, label: 'Кардио' },
] as const;
