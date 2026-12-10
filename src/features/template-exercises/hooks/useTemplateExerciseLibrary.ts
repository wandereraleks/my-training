
import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';

import type {
  UUID,
} from '../../../entities/base';

import {
  useUser,
} from '../../../app/providers/useUser';

import {
  templateExerciseService,
} from '../template-exercise.service';

import type {
  TemplateExerciseLibraryItem,
} from '../library.types';

export function useTemplateExerciseLibrary() {
  const { currentUser } = useUser();

  const result = useLiveQuery(
    async () => {
      try {
        const data =
          await templateExerciseService.getLibrary(
            currentUser.id,
          );

        return {
          data,
          error: null,
        };
      } catch (error) {
        return {
          data: null,
          error:
            error instanceof Error
              ? error.message
              : 'Не удалось загрузить упражнения',
        };
      }
    },
    [currentUser.id],
  );

  const items = useMemo(
    () => result?.data?.items ?? [],
    [result],
  );

  const itemsById = useMemo(
    () =>
      new Map<UUID, TemplateExerciseLibraryItem>(
        items.map(item => [
          item.exercise.id,
          item,
        ]),
      ),
    [items],
  );

  const activeItems = useMemo(
    () =>
      items.filter(
        item => !item.exercise.isArchived,
      ),
    [items],
  );

  const activeExercises = useMemo(
    () =>
      activeItems.map(item => item.exercise),
    [activeItems],
  );

  return {
    items,
    itemsById,
    activeItems,
    activeExercises,
    isLoading: result === undefined,
    error: result?.error ?? null,
  };
}
