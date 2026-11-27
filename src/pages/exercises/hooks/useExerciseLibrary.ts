
import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';

import { db } from '../../../db/database';

import {
  useUser,
} from '../../../app/providers/useUser';

import type {
  UUID,
} from '../../../entities/base';

import type {
  MuscleGroup,
} from '../../../entities/exercise/model';

import type {
  ExerciseLibraryItem,
  ExerciseLibraryFilters,
} from '../types';

import {
  MediaType,
} from '../../../entities/exercise/types';

function normalizeSearch(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase('ru')
    .replace(/ё/g, 'е');
}

function getDescendantIds(
  groups: MuscleGroup[],
  parentId: UUID,
): Set<UUID> {
  const result = new Set<UUID>([parentId]);
  const queue: UUID[] = [parentId];

  while (queue.length > 0) {
    const currentId = queue.shift();

    for (const group of groups) {
      if (
        group.parentId === currentId &&
        !result.has(group.id)
      ) {
        result.add(group.id);
        queue.push(group.id);
      }
    }
  }

  return result;
}

export function useExerciseLibrary(
  filters: ExerciseLibraryFilters,
) {
  const { currentUser } = useUser();
  const userId = currentUser.id;

  const data = useLiveQuery(
    async () => {
      try {
        return await db.transaction(
          'r',
          [
            db.exercises,
            db.muscleGroups,
            db.equipment,
            db.exerciseMuscles,
            db.exerciseEquipment,
            db.exerciseMedia,
          ],
          async () => {
            const [
              exercises,
              muscleGroups,
              equipment,
              exerciseMuscles,
              exerciseEquipment,
              coverMedia,
            ] = await Promise.all([
              db.exercises
                .where('ownerId')
                .equals(userId)
                .toArray(),

              db.muscleGroups
                .where('ownerId')
                .equals(userId)
                .toArray(),

              db.equipment
                .where('ownerId')
                .equals(userId)
                .toArray(),

              db.exerciseMuscles
                .where('ownerId')
                .equals(userId)
                .toArray(),

              db.exerciseEquipment
                .where('ownerId')
                .equals(userId)
                .toArray(),

              db.exerciseMedia
                .where('ownerId')
                .equals(userId)
                .filter(
                  (item) =>
                    item.mediaType === MediaType.IMAGE &&
                    item.isCover &&
                    item.fileId !== null,
                )
                .toArray(),
            ]);

            return {
              exercises,
              muscleGroups,
              equipment,
              exerciseMuscles,
              exerciseEquipment,
              coverMedia,
              error: null,
            };
          },
        );
      } catch (error) {
        console.error(
          'Failed to load exercise library',
          error,
        );

        return {
          exercises: [],
          muscleGroups: [],
          equipment: [],
          exerciseMuscles: [],
          exerciseEquipment: [],
          coverMedia: [],
          error: 'Не удалось загрузить упражнения',
        };
      }
    },
    [userId],
  );

  const items = useMemo<ExerciseLibraryItem[]>(() => {
    if (!data) {
      return [];
    }

    const muscleGroupMap = new Map(
      data.muscleGroups.map(
        (group) => [group.id, group],
      ),
    );

    const equipmentMap = new Map(
      data.equipment.map(
        (item) => [item.id, item],
      ),
    );

    const coverMap = new Map(
      data.coverMedia.map((item) => [
        item.exerciseId,
        item.thumbnailId ?? item.fileId,
      ]),
    );

    return data.exercises.map((exercise) => {
      const muscles = data.exerciseMuscles
        .filter(
          (relation) =>
            relation.exerciseId === exercise.id,
        )
        .flatMap((relation) => {
          const group = muscleGroupMap.get(
            relation.muscleGroupId,
          );

          return group
            ? [{ group, role: relation.role }]
            : [];
        });

      const equipment = data.exerciseEquipment
        .filter(
          (relation) =>
            relation.exerciseId === exercise.id,
        )
        .flatMap((relation) => {
          const item = equipmentMap.get(
            relation.equipmentId,
          );

          return item ? [item] : [];
        });

      return {
        exercise,
        muscles,
        equipment,
        coverFileId:
          coverMap.get(exercise.id) ?? null,
      };
    });
  }, [data]);

  const filteredItems = useMemo(() => {
    const search = normalizeSearch(filters.search);

    const muscleIds =
      filters.muscleGroupId && data
        ? getDescendantIds(
            data.muscleGroups,
            filters.muscleGroupId,
          )
        : null;

    return items
      .filter((item) => {
        const { exercise } = item;

        if (
          !filters.includeArchived &&
          exercise.isArchived
        ) {
          return false;
        }

        if (
          search &&
          !normalizeSearch(exercise.name)
            .includes(search)
        ) {
          return false;
        }

        if (
          filters.activityType !== 'ALL' &&
          exercise.activityType !==
            filters.activityType
        ) {
          return false;
        }

        if (
          muscleIds &&
          !item.muscles.some(
            (muscle) =>
              muscleIds.has(muscle.group.id),
          )
        ) {
          return false;
        }

        if (
          filters.equipmentId &&
          !item.equipment.some(
            (equipment) =>
              equipment.id === filters.equipmentId,
          )
        ) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        const comparison =
          a.exercise.name.localeCompare(
            b.exercise.name,
            'ru',
          );

        return filters.sortOrder === 'NAME_ASC'
          ? comparison
          : -comparison;
      });
  }, [items, filters, data]);

  const muscleGroups = useMemo(
    () =>
      [...(data?.muscleGroups ?? [])].sort(
        (a, b) =>
          a.name.localeCompare(b.name, 'ru'),
      ),
    [data],
  );

  const equipment = useMemo(
    () =>
      [...(data?.equipment ?? [])].sort(
        (a, b) =>
          a.name.localeCompare(b.name, 'ru'),
      ),
    [data],
  );

  return {
    items: filteredItems,
    totalCount: items.length,
    activeCount: items.filter(
      (item) => !item.exercise.isArchived,
    ).length,
    filteredCount: filteredItems.length,
    muscleGroups,
    equipment,
    isLoading: data === undefined,
    error: data?.error ?? null,
  };
}
