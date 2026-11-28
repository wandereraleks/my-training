
import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';

import { useUser } from '../../../app/providers/useUser';

import {
  workoutTemplateRepository,
} from '../../../db/repositories/workout-template.repository';

import type {
  WorkoutTemplateListItem,
} from '../../../entities/workout-template/read-models';

import type { TemplateLibraryFilters } from '../types';

function normalize(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase('ru')
    .replace(/ё/g, 'е');
}

export function useTemplateLibrary(
  filters: TemplateLibraryFilters,
) {
  const { currentUser } = useUser();

  const result = useLiveQuery(
    async () => {
      try {
        const templates =
          await workoutTemplateRepository.getAll(
            currentUser.id,
            { includeArchived: true },
          );

        return {
          templates,
          error: null,
        };
      } catch (error) {
        return {
          templates: [] as WorkoutTemplateListItem[],
          error:
            error instanceof Error
              ? error.message
              : 'Не удалось загрузить шаблоны',
        };
      }
    },
    [currentUser.id],
  );

  return useMemo(() => {
    const templates = result?.templates ?? [];

    const search = normalize(filters.search);

    const items = templates
      .filter(({ template, currentVersion }) => {
        if (!filters.includeArchived && template.isArchived) {
          return false;
        }

        if (
          filters.workoutType !== 'ALL' &&
          currentVersion.workoutType !== filters.workoutType
        ) {
          return false;
        }

        return normalize(currentVersion.name).includes(search);
      })
      .sort((a, b) => {
        const comparison =
          a.currentVersion.name.localeCompare(
            b.currentVersion.name,
            'ru',
          );

        return (
          (filters.sortOrder === 'NAME_ASC'
            ? comparison
            : -comparison) ||
          a.template.id.localeCompare(b.template.id)
        );
      });

    return {
      items,
      totalCount: templates.length,
      activeCount: templates.filter(
        item => !item.template.isArchived,
      ).length,
      filteredCount: items.length,
      isLoading: result === undefined,
      error: result?.error ?? null,
    };
  }, [result, filters]);
}
