
import { db } from '../database';

import type {
  UUID,
} from '../../entities/base';

import type {
  MediaFile,
  CreateMediaFileInput,
  MediaStorageStats,
} from '../../entities/exercise/media';

import {
  createOwnedEntity,
} from '../../shared/lib/entity';

export interface MediaFileRepository {
  create(
    userId: UUID,
    input: CreateMediaFileInput,
  ): Promise<MediaFile>;

  getById(
    userId: UUID,
    fileId: UUID,
  ): Promise<MediaFile | undefined>;

  getAll(
    userId: UUID,
  ): Promise<MediaFile[]>;

  getStorageStats(
    userId: UUID,
  ): Promise<MediaStorageStats>;

  deleteIfUnused(
    userId: UUID,
    fileId: UUID,
  ): Promise<boolean>;
}

class LocalMediaFileRepository
  implements MediaFileRepository
{
  async create(
    userId: UUID,
    input: CreateMediaFileInput,
  ): Promise<MediaFile> {
    const fileName =
      input.fileName.trim();

    if (!fileName) {
      throw new Error(
        'Название файла обязательно',
      );
    }

    if (!(input.blob instanceof Blob)) {
      throw new Error(
        'Некорректный бинарный файл',
      );
    }

    if (input.blob.size === 0) {
      throw new Error(
        'Нельзя сохранить пустой файл',
      );
    }

    const mimeType =
      input.blob.type.toLowerCase();

    if (
      !mimeType.startsWith('image/') &&
      !mimeType.startsWith('video/')
    ) {
      throw new Error(
        'Неподдерживаемый тип медиафайла',
      );
    }

    const mediaFile: MediaFile = {
      ...createOwnedEntity(userId),

      fileName,
      mimeType,

      sizeBytes: input.blob.size,
      blob: input.blob,
    };

    await db.mediaFiles.add(mediaFile);

    return mediaFile;
  }

  async getById(
    userId: UUID,
    fileId: UUID,
  ): Promise<MediaFile | undefined> {
    const file =
      await db.mediaFiles.get(fileId);

    if (!file || file.ownerId !== userId) {
      return undefined;
    }

    return file;
  }

  async getAll(
    userId: UUID,
  ): Promise<MediaFile[]> {
    return db.mediaFiles
      .where('ownerId')
      .equals(userId)
      .toArray();
  }

  async getStorageStats(
    userId: UUID,
  ): Promise<MediaStorageStats> {
    const stats: MediaStorageStats = {
      totalFiles: 0,
      totalSizeBytes: 0,

      imageFiles: 0,
      imageSizeBytes: 0,

      videoFiles: 0,
      videoSizeBytes: 0,

      otherFiles: 0,
      otherSizeBytes: 0,
    };

    await db.mediaFiles
      .where('ownerId')
      .equals(userId)
      .each((file) => {
        stats.totalFiles += 1;

        stats.totalSizeBytes +=
          file.sizeBytes;

        if (
          file.mimeType.startsWith('image/')
        ) {
          stats.imageFiles += 1;

          stats.imageSizeBytes +=
            file.sizeBytes;
        } else if (
          file.mimeType.startsWith('video/')
        ) {
          stats.videoFiles += 1;

          stats.videoSizeBytes +=
            file.sizeBytes;
        } else {
          stats.otherFiles += 1;

          stats.otherSizeBytes +=
            file.sizeBytes;
        }
      });

    return stats;
  }

  async deleteIfUnused(
    userId: UUID,
    fileId: UUID,
  ): Promise<boolean> {
    return db.transaction(
      'rw',
      [
        db.mediaFiles,
        db.exerciseMedia,
        db.exerciseSetups,
      ],
      async () => {
        const file =
          await this.getById(
            userId,
            fileId,
          );

        if (!file) {
          return false;
        }

        const mediaReferences =
          await db.exerciseMedia
            .where('fileId')
            .equals(fileId)
            .count();

        if (mediaReferences > 0) {
          return false;
        }

        const thumbnailReferences =
          await db.exerciseMedia
            .where('thumbnailId')
            .equals(fileId)
            .count();

        if (thumbnailReferences > 0) {
          return false;
        }

        const setupReference =
          await db.exerciseSetups
            .filter((setup) =>
              setup.photoIds.includes(fileId),
            )
            .first();

        if (setupReference) {
          return false;
        }

        await db.mediaFiles.delete(fileId);

        return true;
      },
    );
  }
}

export const mediaFileRepository:
  MediaFileRepository =
    new LocalMediaFileRepository();
