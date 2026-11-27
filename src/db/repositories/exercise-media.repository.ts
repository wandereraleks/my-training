
import { db } from '../database';

import type {
  UUID,
} from '../../entities/base';

import type {
  ExerciseMedia,
  AddExerciseImageInput,
} from '../../entities/exercise/media';

import {
  MediaType,
  MediaSourceType,
} from '../../entities/exercise/types';

import {
  createOwnedEntity,
  now,
} from '../../shared/lib/entity';

import {
  mediaFileRepository,
} from './media-file.repository';

export interface ExerciseMediaRepository {
  getAll(
    userId: UUID,
    exerciseId: UUID,
  ): Promise<ExerciseMedia[]>;

  getById(
    userId: UUID,
    mediaId: UUID,
  ): Promise<ExerciseMedia | undefined>;

  addImage(
    userId: UUID,
    input: AddExerciseImageInput,
  ): Promise<ExerciseMedia>;

  updateCaption(
    userId: UUID,
    mediaId: UUID,
    caption: string,
  ): Promise<ExerciseMedia>;

  setCover(
    userId: UUID,
    mediaId: UUID,
  ): Promise<void>;

  reorder(
    userId: UUID,
    exerciseId: UUID,
    orderedMediaIds: UUID[],
  ): Promise<void>;

  remove(
    userId: UUID,
    mediaId: UUID,
  ): Promise<void>;
}

class LocalExerciseMediaRepository
  implements ExerciseMediaRepository
{
  async getAll(
    userId: UUID,
    exerciseId: UUID,
  ): Promise<ExerciseMedia[]> {
    const items = await db.exerciseMedia
      .where('exerciseId')
      .equals(exerciseId)
      .filter(
        (item) => item.ownerId === userId,
      )
      .toArray();

    return items.sort(
      (a, b) => a.sortOrder - b.sortOrder,
    );
  }

  async getById(
    userId: UUID,
    mediaId: UUID,
  ): Promise<ExerciseMedia | undefined> {
    const item =
      await db.exerciseMedia.get(mediaId);

    if (!item || item.ownerId !== userId) {
      return undefined;
    }

    return item;
  }

  async addImage(
    userId: UUID,
    input: AddExerciseImageInput,
  ): Promise<ExerciseMedia> {
    return db.transaction(
      'rw',
      [
        db.exercises,
        db.exerciseMedia,
        db.mediaFiles,
      ],
      async () => {
        await this.validateExercise(
          userId,
          input.exerciseId,
        );

        const existingItems =
          await this.getAll(
            userId,
            input.exerciseId,
          );

        const existingImages =
          existingItems.filter(
            (item) =>
              item.mediaType === MediaType.IMAGE,
          );

        const isCover =
          existingImages.length === 0 ||
          input.isCover === true;

        const sortOrder =
          existingItems.length === 0
            ? 0
            : Math.max(
                ...existingItems.map(
                  (item) => item.sortOrder,
                ),
              ) + 1;

        const imageFile =
          await mediaFileRepository.create(
            userId,
            {
              fileName:
                input.processedImage.image.fileName,
              blob:
                input.processedImage.image.blob,
            },
          );

        const thumbnailFile =
          await mediaFileRepository.create(
            userId,
            {
              fileName:
                input.processedImage.thumbnail.fileName,
              blob:
                input.processedImage.thumbnail.blob,
            },
          );

        if (isCover) {
          await this.clearCover(
            userId,
            input.exerciseId,
          );
        }

        const media: ExerciseMedia = {
          ...createOwnedEntity(userId),

          exerciseId: input.exerciseId,

          mediaType: MediaType.IMAGE,
          sourceType: MediaSourceType.LOCAL,

          fileId: imageFile.id,
          thumbnailId: thumbnailFile.id,
          externalUrl: null,

          caption: input.caption?.trim() ?? '',

          sortOrder,
          isCover,
          durationSec: null,
        };

        await db.exerciseMedia.add(media);

        return media;
      },
    );
  }

  async updateCaption(
    userId: UUID,
    mediaId: UUID,
    caption: string,
  ): Promise<ExerciseMedia> {
    return db.transaction(
      'rw',
      db.exerciseMedia,
      async () => {
        const media =
          await this.requireMedia(
            userId,
            mediaId,
          );

        const updated: ExerciseMedia = {
          ...media,
          caption: caption.trim(),
          updatedAt: now(),
          updatedBy: userId,
        };

        await db.exerciseMedia.put(updated);

        return updated;
      },
    );
  }

  async setCover(
    userId: UUID,
    mediaId: UUID,
  ): Promise<void> {
    await db.transaction(
      'rw',
      db.exerciseMedia,
      async () => {
        const media =
          await this.requireMedia(
            userId,
            mediaId,
          );

        if (
          media.mediaType !== MediaType.IMAGE
        ) {
          throw new Error(
            'Главной может быть только фотография',
          );
        }

        await this.clearCover(
          userId,
          media.exerciseId,
        );

        await db.exerciseMedia.update(
          media.id,
          {
            isCover: true,
            updatedAt: now(),
            updatedBy: userId,
          },
        );
      },
    );
  }

  async reorder(
    userId: UUID,
    exerciseId: UUID,
    orderedMediaIds: UUID[],
  ): Promise<void> {
    await db.transaction(
      'rw',
      [
        db.exercises,
        db.exerciseMedia,
      ],
      async () => {
        await this.validateExercise(
          userId,
          exerciseId,
        );

        const items = await this.getAll(
          userId,
          exerciseId,
        );

        const images = items.filter(
          (item) =>
            item.mediaType === MediaType.IMAGE,
        );

        const imageMap = new Map(
          images.map(
            (item) => [item.id, item],
          ),
        );

        const uniqueIds = new Set(
          orderedMediaIds,
        );

        if (
          orderedMediaIds.length !==
            images.length ||
          uniqueIds.size !== images.length ||
          orderedMediaIds.some(
            (id) => !imageMap.has(id),
          )
        ) {
          throw new Error(
            'Некорректный список фотографий',
          );
        }

        const orderedImages =
          orderedMediaIds.map(
            (id) => imageMap.get(id)!,
          );

        let imageIndex = 0;

        const timestamp = now();

        const updatedItems = items.map(
          (item, index) => {
            const orderedItem =
              item.mediaType === MediaType.IMAGE
                ? orderedImages[imageIndex++]
                : item;

            return {
              ...orderedItem,
              sortOrder: index,
              updatedAt: timestamp,
              updatedBy: userId,
            };
          },
        );

        await db.exerciseMedia.bulkPut(
          updatedItems,
        );
      },
    );
  }

  async remove(
    userId: UUID,
    mediaId: UUID,
  ): Promise<void> {
    await db.transaction(
      'rw',
      [
        db.exerciseMedia,
        db.mediaFiles,
        db.exerciseSetups,
      ],
      async () => {
        const media =
          await this.requireMedia(
            userId,
            mediaId,
          );

        await db.exerciseMedia.delete(
          media.id,
        );

        const remainingItems =
          await this.getAll(
            userId,
            media.exerciseId,
          );

        const remainingImages =
          remainingItems.filter(
            (item) =>
              item.mediaType === MediaType.IMAGE,
          );

        const hasCover =
          remainingImages.some(
            (item) => item.isCover,
          );

        const nextCoverId =
          !hasCover &&
          remainingImages.length > 0
            ? remainingImages[0].id
            : null;

        const timestamp = now();

        const updatedItems =
          remainingItems.map(
            (item, index) => ({
              ...item,

              sortOrder: index,

              isCover:
                item.mediaType === MediaType.IMAGE &&
                (
                  item.isCover ||
                  item.id === nextCoverId
                ),

              updatedAt: timestamp,
              updatedBy: userId,
            }),
          );

        if (updatedItems.length > 0) {
          await db.exerciseMedia.bulkPut(
            updatedItems,
          );
        }

        const fileIds = new Set(
          [
            media.fileId,
            media.thumbnailId,
          ].filter(
            (id): id is UUID => id !== null,
          ),
        );

        for (const fileId of fileIds) {
          await mediaFileRepository.deleteIfUnused(
            userId,
            fileId,
          );
        }
      },
    );
  }

  private async requireMedia(
    userId: UUID,
    mediaId: UUID,
  ): Promise<ExerciseMedia> {
    const media = await this.getById(
      userId,
      mediaId,
    );

    if (!media) {
      throw new Error(
        'Медиафайл не найден',
      );
    }

    return media;
  }

  private async validateExercise(
    userId: UUID,
    exerciseId: UUID,
  ): Promise<void> {
    const exercise =
      await db.exercises.get(exerciseId);

    if (
      !exercise ||
      exercise.ownerId !== userId
    ) {
      throw new Error(
        'Упражнение не найдено',
      );
    }
  }

  private async clearCover(
    userId: UUID,
    exerciseId: UUID,
  ): Promise<void> {
    await db.exerciseMedia
      .where('exerciseId')
      .equals(exerciseId)
      .filter(
        (item) =>
          item.ownerId === userId &&
          item.isCover,
      )
      .modify({
        isCover: false,
        updatedAt: now(),
        updatedBy: userId,
      });
  }
}

export const exerciseMediaRepository:
  ExerciseMediaRepository =
    new LocalExerciseMediaRepository();
