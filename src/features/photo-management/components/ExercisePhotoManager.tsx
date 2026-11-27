
import {
  useCallback,
  useRef,
  useState,
} from 'react';

import {
  useLiveQuery,
} from 'dexie-react-hooks';

import {
  ArrowLeft,
  Images,
  LoaderCircle,
} from 'lucide-react';

import {
  useUser,
} from '../../../app/providers/useUser';

import type {
  UUID,
} from '../../../entities/base';

import {
  MediaType,
} from '../../../entities/exercise/types';

import {
  exerciseMediaRepository,
} from '../../../db/repositories/exercise-media.repository';

import type {
  ProcessedImage,
} from '../../../shared/lib/image-processing/types';

import PhotoUploader from
  '../../photo-upload/components/PhotoUploader';

import PhotoViewer from
  '../../photo-viewer/components/PhotoViewer';

import PhotoManagementItem from
  './PhotoManagementItem';

import type {
  ExercisePhotoManagerProps,
  ManagedPhoto,
} from '../types';

import '../photo-management.css';

export default function ExercisePhotoManager({
  exerciseId,
  exerciseName,
  onClose,
}: ExercisePhotoManagerProps) {
  const { currentUser } = useUser();

  const userId = currentUser.id;

  const actionRef = useRef(false);

  const [isProcessing, setIsProcessing] =
    useState(false);

  const [isUploading, setIsUploading] =
    useState(false);

  const [actionError, setActionError] =
    useState<string | null>(null);

  const [viewerIndex, setViewerIndex] =
    useState<number | null>(null);

  const result = useLiveQuery(
    async () => {
      try {
        const items =
          await exerciseMediaRepository.getAll(
            userId,
            exerciseId,
          );

        const photos: ManagedPhoto[] = items
          .filter(
            (item) =>
              item.mediaType === MediaType.IMAGE &&
              item.fileId !== null,
          )
          .map((item) => ({
            id: item.id,
            fileId: item.fileId!,
            thumbnailId: item.thumbnailId,
            caption: item.caption,
            sortOrder: item.sortOrder,
            isCover: item.isCover,
          }));

        return {
          photos,
          error: null,
        };
      } catch (error) {
        return {
          photos: [],
          error:
            error instanceof Error
              ? error.message
              : 'Не удалось загрузить фотографии',
        };
      }
    },
    [userId, exerciseId],
  );

  const photos = result?.photos ?? [];

  const isBusy =
    isProcessing || isUploading;

  const closeViewer = useCallback(() => {
    setViewerIndex(null);
  }, []);

  async function handleUpload(
    image: ProcessedImage,
  ): Promise<void> {
    await exerciseMediaRepository.addImage(
      userId,
      {
        exerciseId,
        processedImage: image,
      },
    );
  }

  async function runAction(
    action: () => Promise<unknown>,
    rethrow = false,
  ): Promise<void> {
    if (
      actionRef.current ||
      isUploading
    ) {
      if (rethrow) {
        throw new Error(
          'Дождитесь завершения текущей операции',
        );
      }

      return;
    }

    actionRef.current = true;

    setIsProcessing(true);
    setActionError(null);

    try {
      await action();
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : 'Не удалось выполнить операцию',
      );

      if (rethrow) {
        throw error;
      }
    } finally {
      actionRef.current = false;
      setIsProcessing(false);
    }
  }

  async function handleSaveCaption(
    mediaId: UUID,
    caption: string,
  ): Promise<void> {
    await runAction(
      () =>
        exerciseMediaRepository.updateCaption(
          userId,
          mediaId,
          caption,
        ),
      true,
    );
  }

  async function handleMove(
    index: number,
    direction: -1 | 1,
  ): Promise<void> {
    const targetIndex =
      index + direction;

    if (
      targetIndex < 0 ||
      targetIndex >= photos.length
    ) {
      return;
    }

    const orderedIds = photos.map(
      (photo) => photo.id,
    );

    [
      orderedIds[index],
      orderedIds[targetIndex],
    ] = [
      orderedIds[targetIndex],
      orderedIds[index],
    ];

    await runAction(() =>
      exerciseMediaRepository.reorder(
        userId,
        exerciseId,
        orderedIds,
      ),
    );
  }

  async function handleSetCover(
    mediaId: UUID,
  ): Promise<void> {
    await runAction(() =>
      exerciseMediaRepository.setCover(
        userId,
        mediaId,
      ),
    );
  }

  async function handleRemove(
    mediaId: UUID,
  ): Promise<void> {
    await runAction(() =>
      exerciseMediaRepository.remove(
        userId,
        mediaId,
      ),
    );
  }

  function handleClose() {
    if (isBusy || actionRef.current) {
      return;
    }

    onClose();
  }

  return (
    <section
      className="exercise-photo-manager"
      aria-busy={isBusy}
    >
      <header className="photo-manager-header">
        <button
          type="button"
          className="photo-management-icon-button"
          aria-label="Вернуться к упражнению"
          disabled={isBusy}
          onClick={handleClose}
        >
          <ArrowLeft size={22} />
        </button>

        <div className="photo-manager-title">
          <h1>
            Управление фотографиями
          </h1>

          <p>{exerciseName}</p>
        </div>
      </header>

      {!result && (
        <div className="photo-manager-empty">
          <LoaderCircle
            size={28}
            className="local-image-spinner"
          />

          <p>
            Загрузка фотографий...
          </p>
        </div>
      )}

      {result?.error && (
        <p
          className="photo-management-error"
          role="alert"
        >
          {result.error}
        </p>
      )}

      {result && !result.error && (
        <>
          <PhotoUploader
            onUpload={handleUpload}
            onProcessingChange={
              setIsUploading
            }
            disabled={isProcessing}
          />

          {actionError && (
            <p
              className="photo-management-error"
              role="alert"
            >
              {actionError}
            </p>
          )}

          <div className="photo-manager-list-header">
            <h2>Фотографии</h2>

            <span>
              {photos.length} шт.
            </span>
          </div>

          {photos.length === 0 ? (
            <div className="photo-manager-empty">
              <Images size={36} />

              <strong>
                Фотографий пока нет
              </strong>

              <p>
                Добавьте фотографии техники
                выполнения упражнения.
              </p>
            </div>
          ) : (
            <div className="photo-manager-list">
              {photos.map(
                (photo, index) => (
                  <PhotoManagementItem
                    key={photo.id}
                    photo={photo}
                    index={index}
                    total={photos.length}
                    disabled={isBusy}
                    onPreview={() =>
                      setViewerIndex(index)
                    }
                    onSaveCaption={(caption) =>
                      handleSaveCaption(
                        photo.id,
                        caption,
                      )
                    }
                    onMoveUp={() =>
                      handleMove(index, -1)
                    }
                    onMoveDown={() =>
                      handleMove(index, 1)
                    }
                    onSetCover={() =>
                      handleSetCover(photo.id)
                    }
                    onRemove={() =>
                      handleRemove(photo.id)
                    }
                  />
                ),
              )}
            </div>
          )}
        </>
      )}

      {viewerIndex !== null &&
        photos.length > 0 && (
          <PhotoViewer
            photos={photos}
            initialIndex={viewerIndex}
            onClose={closeViewer}
          />
        )}
    </section>
  );
}
