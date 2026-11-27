
import { db } from '../database';

import type {
  UUID,
} from '../../entities/base';

import type {
  ExerciseMedia,
  AddExerciseImageInput,
  AddExerciseLocalVideoInput,
  AddExerciseExternalVideoInput,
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
  MAX_VIDEO_SIZE_BYTES,
  SUPPORTED_VIDEO_MIME_TYPES,
} from '../../shared/lib/video-processing/config';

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

  addLocalVideo(
    userId: UUID,
    input: AddExerciseLocalVideoInput,
  ): Promise<ExerciseMedia>;

  addExternalVideo(
    userId: UUID,
    input: AddExerciseExternalVideoInput,
  ): Promise<ExerciseMedia>;

  updateExternalVideoUrl(
    userId: UUID,
    mediaId: UUID,
    externalUrl: string,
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

  reorderVideos(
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
          this.getNextSortOrder(existingItems);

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

  async addLocalVideo(
    userId: UUID,
    input: AddExerciseLocalVideoInput,
  ): Promise<ExerciseMedia> {
    const video = input.processedVideo;

    if (
      !video.blob ||
      video.blob.size === 0
    ) {
      throw new Error(
        'Видео не содержит данных',
      );
    }

    if (
      video.blob.size >
      MAX_VIDEO_SIZE_BYTES
    ) {
      throw new Error(
        'Размер видео превышает 100 МБ',
      );
    }

    const isSupportedMime =
      SUPPORTED_VIDEO_MIME_TYPES.some(
        (item) => item === video.blob.type,
      );

    if (!isSupportedMime) {
      throw new Error(
        'Неподдерживаемый формат видео',
      );
    }

    const duration =
      video.metadata.durationSec;

    const durationSec =
      duration !== null &&
      Number.isFinite(duration) &&
      duration > 0
        ? duration
        : null;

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

        const videoFile =
          await mediaFileRepository.create(
            userId,
            {
              fileName: video.fileName,
              blob: video.blob,
            },
          );

        const media: ExerciseMedia = {
          ...createOwnedEntity(userId),

          exerciseId: input.exerciseId,

          mediaType: MediaType.VIDEO,
          sourceType: MediaSourceType.LOCAL,

          fileId: videoFile.id,
          thumbnailId: null,
          externalUrl: null,

          caption: input.caption?.trim() ?? '',

          sortOrder:
            this.getNextSortOrder(existingItems),

          isCover: false,
          durationSec,
        };

        await db.exerciseMedia.add(media);

        return media;
      },
    );
  }

  async addExternalVideo(
    userId: UUID,
    input: AddExerciseExternalVideoInput,
  ): Promise<ExerciseMedia> {
    const externalUrl =
      this.validateExternalUrl(
        input.externalUrl,
      );

    return db.transaction(
      'rw',
      [
        db.exercises,
        db.exerciseMedia,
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

        const media: ExerciseMedia = {
          ...createOwnedEntity(userId),

          exerciseId: input.exerciseId,

          mediaType: MediaType.VIDEO,
          sourceType: MediaSourceType.EXTERNAL,

          fileId: null,
          thumbnailId: null,
          externalUrl,

          caption: input.caption?.trim() ?? '',

          sortOrder:
            this.getNextSortOrder(existingItems),

          isCover: false,
          durationSec: null,
        };

        await db.exerciseMedia.add(media);

        return media;
      },
    );
  }

  async updateExternalVideoUrl(
    userId: UUID,
    mediaId: UUID,
    externalUrl: string,
  ): Promise<ExerciseMedia> {
    const validatedUrl =
      this.validateExternalUrl(externalUrl);

    return db.transaction(
      'rw',
      db.exerciseMedia,
      async () => {
        const media =
          await this.requireMedia(
            userId,
            mediaId,
          );

        if (
          media.mediaType !== MediaType.VIDEO ||
          media.sourceType !== MediaSourceType.EXTERNAL
        ) {
          throw new Error(
            'Изменить ссылку можно только у внешнего видео',
          );
        }

        const updated: ExerciseMedia = {
          ...media,
          externalUrl: validatedUrl,
          updatedAt: now(),
          updatedBy: userId,
        };

        await db.exerciseMedia.put(updated);

        return updated;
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
    await this.reorderByType(
      userId,
      exerciseId,
      orderedMediaIds,
      MediaType.IMAGE,
    );
  }

  async reorderVideos(
    userId: UUID,
    exerciseId: UUID,
    orderedMediaIds: UUID[],
  ): Promise<void> {
    await this.reorderByType(
      userId,
      exerciseId,
      orderedMediaIds,
      MediaType.VIDEO,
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

  private async reorderByType(
    userId: UUID,
    exerciseId: UUID,
    orderedMediaIds: UUID[],
    mediaType: MediaType,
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

        const items =
          await this.getAll(
            userId,
            exerciseId,
          );

        const targetItems =
          items.filter(
            (item) =>
              item.mediaType === mediaType,
          );

        const itemMap = new Map(
          targetItems.map(
            (item) => [item.id, item],
          ),
        );

        const uniqueIds =
          new Set(orderedMediaIds);

        if (
          orderedMediaIds.length !==
            targetItems.length ||
          uniqueIds.size !==
            targetItems.length ||
          orderedMediaIds.some(
            (id) => !itemMap.has(id),
          )
        ) {
          throw new Error(
            mediaType === MediaType.IMAGE
              ? 'Некорректный список фотографий'
              : 'Некорректный список видео',
          );
        }

        const orderedItems =
          orderedMediaIds.map(
            (id) => itemMap.get(id)!,
          );

        let targetIndex = 0;

        const timestamp = now();

        const updatedItems =
          items.map(
            (item, index) => {
              const orderedItem =
                item.mediaType === mediaType
                  ? orderedItems[targetIndex++]
                  : item;

              return {
                ...orderedItem,
                sortOrder: index,
                updatedAt: timestamp,
                updatedBy: userId,
              };
            },
          );

        if (updatedItems.length > 0) {
          await db.exerciseMedia.bulkPut(
            updatedItems,
          );
        }
      },
    );
  }

  private getNextSortOrder(
    items: ExerciseMedia[],
  ): number {
    return items.length === 0
      ? 0
      : Math.max(
          ...items.map(
            (item) => item.sortOrder,
          ),
        ) + 1;
  }

  private validateExternalUrl(
    value: string,
  ): string {
    const trimmedValue = value.trim();

    if (!trimmedValue) {
      throw new Error(
        'Введите ссылку на видео',
      );
    }

    let url: URL;

    try {
      url = new URL(trimmedValue);
    } catch {
      throw new Error(
        'Введите корректную ссылку на видео',
      );
    }

    if (url.protocol !== 'https:') {
      throw new Error(
        'Допускаются только HTTPS-ссылки',
      );
    }

    if (url.username || url.password) {
      throw new Error(
        'Ссылка не должна содержать логин или пароль',
      );
    }

    return url.href;
  }

  private async requireMedia(
    userId: UUID,
    mediaId: UUID,
  ): Promise<ExerciseMedia> {
    const media =
      await this.getById(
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
