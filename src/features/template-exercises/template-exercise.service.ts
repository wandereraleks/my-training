
import { db } from '../../db/database';

import type {
  UUID,
} from '../../entities/base';

import {
  MediaType,
} from '../../entities/exercise/types';

import type {
  TemplateExerciseLibraryData,
  TemplateExerciseLibraryItem,
} from './library.types';

class TemplateExerciseService {
  async getLibrary(
    userId: UUID,
  ): Promise<TemplateExerciseLibraryData> {
    return db.transaction(
      'r',
      [
        db.exercises,
        db.exerciseSetups,
        db.exerciseMedia,
        db.exerciseAlternatives,
      ],
      async () => {
        const [
          exercises,
          setups,
          media,
          alternatives,
        ] = await Promise.all([
          db.exercises
            .where('ownerId')
            .equals(userId)
            .toArray(),

          db.exerciseSetups
            .where('ownerId')
            .equals(userId)
            .toArray(),

          db.exerciseMedia
            .where('ownerId')
            .equals(userId)
            .toArray(),

          db.exerciseAlternatives
            .where('ownerId')
            .equals(userId)
            .toArray(),
        ]);

        const activeExerciseIds = new Set(
          exercises
            .filter(exercise => !exercise.isArchived)
            .map(exercise => exercise.id),
        );

        const items: TemplateExerciseLibraryItem[] =
          exercises.map(exercise => {
            const exerciseSetups = setups
              .filter(
                setup =>
                  setup.exerciseId === exercise.id,
              )
              .sort((a, b) => {
                if (a.isDefault !== b.isDefault) {
                  return a.isDefault ? -1 : 1;
                }

                return a.name.localeCompare(
                  b.name,
                  'ru',
                );
              });

            const images = media
              .filter(
                item =>
                  item.exerciseId === exercise.id &&
                  item.mediaType === MediaType.IMAGE,
              )
              .sort(
                (a, b) => a.sortOrder - b.sortOrder,
              );

            const cover =
              images.find(item => item.isCover) ??
              images[0];

            const alternativeIds = alternatives
              .filter(
                relation =>
                  relation.exerciseId === exercise.id &&
                  activeExerciseIds.has(
                    relation.alternativeId,
                  ),
              )
              .sort(
                (a, b) => a.priority - b.priority,
              )
              .map(
                relation => relation.alternativeId,
              );

            return {
              exercise,
              setups: exerciseSetups,
              coverFileId:
                cover?.thumbnailId ??
                cover?.fileId ??
                null,
              alternativeIds,
            };
          });

        items.sort(
          (a, b) =>
            a.exercise.name.localeCompare(
              b.exercise.name,
              'ru',
            ),
        );

        return { items };
      },
    );
  }
}

export const templateExerciseService =
  new TemplateExerciseService();
