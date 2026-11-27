
import {
  useRef,
  useState,
} from 'react';

import {
  useLiveQuery,
} from 'dexie-react-hooks';

import {
  ArrowLeft,
  Film,
  Link,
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
  MediaSourceType,
} from '../../../entities/exercise/types';

import {
  exerciseMediaRepository,
} from '../../../db/repositories/exercise-media.repository';

import {
  mediaFileRepository,
} from '../../../db/repositories/media-file.repository';

import type {
  ProcessedVideo,
} from '../../../shared/lib/video-processing/types';

import VideoUploader from
  '../../video-upload/components/VideoUploader';

import ExternalVideoForm from
  './ExternalVideoForm';

import VideoManagementItem from
  './VideoManagementItem';

import type {
  ExerciseVideoManagerProps,
  ManagedVideo,
} from '../types';

import '../video-management.css';

export default function ExerciseVideoManager({
  exerciseId,
  exerciseName,
  onClose,
}: ExerciseVideoManagerProps) {
  const { currentUser } = useUser();

  const userId = currentUser.id;

  const actionRef = useRef(false);

  const uploadingRef = useRef(false);

  const [isProcessing, setIsProcessing] =
    useState(false);

  const [isUploading, setIsUploading] =
    useState(false);

  const [isLinkFormOpen, setIsLinkFormOpen] =
    useState(false);

  const [actionError, setActionError] =
    useState<string | null>(null);

  const [playingVideoId, setPlayingVideoId] =
    useState<UUID | null>(null);

  const result = useLiveQuery(
    async () => {
      try {
        const items =
          await exerciseMediaRepository.getAll(
            userId,
            exerciseId,
          );

        const videoItems = items.filter(
          (item) =>
            item.mediaType === MediaType.VIDEO,
        );

        const videos: ManagedVideo[] = [];

        for (const item of videoItems) {
          const isLocal =
            item.sourceType ===
            MediaSourceType.LOCAL;

          const file =
            isLocal && item.fileId
              ? await mediaFileRepository.getById(
                  userId,
                  item.fileId,
                )
              : undefined;

          videos.push({
            id: item.id,

            sourceType: item.sourceType,

            fileId: item.fileId,
            externalUrl: item.externalUrl,

            fileName: file?.fileName ?? null,
            sizeBytes: file?.sizeBytes ?? null,

            durationSec: item.durationSec,

            caption: item.caption,
            sortOrder: item.sortOrder,

            isFileMissing: isLocal && !file,
          });
        }

        return {
          videos,
          error: null,
        };
      } catch (error) {
        return {
          videos: [] as ManagedVideo[],

          error:
            error instanceof Error
              ? error.message
              : 'Не удалось загрузить видео',
        };
      }
    },
    [userId, exerciseId],
  );

  const videos = result?.videos ?? [];

  const isBusy =
    isProcessing || isUploading;

  function handleProcessingChange(
    processing: boolean,
  ) {
    uploadingRef.current = processing;

    setIsUploading(processing);

    if (processing) {
      setActionError(null);
    }
  }

  async function handleUpload(
    video: ProcessedVideo,
  ): Promise<void> {
    if (actionRef.current) {
      throw new Error(
        'Дождитесь завершения текущей операции',
      );
    }

    await exerciseMediaRepository.addLocalVideo(
      userId,
      {
        exerciseId,
        processedVideo: video,
      },
    );
  }

  async function runAction(
    action: () => Promise<unknown>,
    rethrow = false,
  ): Promise<void> {
    if (
      actionRef.current ||
      uploadingRef.current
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

  async function handleAddExternalVideo(
    externalUrl: string,
    caption: string,
  ): Promise<void> {
    await runAction(
      () =>
        exerciseMediaRepository.addExternalVideo(
          userId,
          {
            exerciseId,
            externalUrl,
            caption,
          },
        ),
      true,
    );

    setIsLinkFormOpen(false);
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

  async function handleSaveUrl(
    mediaId: UUID,
    externalUrl: string,
  ): Promise<void> {
    await runAction(
      () =>
        exerciseMediaRepository.updateExternalVideoUrl(
          userId,
          mediaId,
          externalUrl,
        ),
      true,
    );
  }

  async function handleMove(
    index: number,
    direction: -1 | 1,
  ): Promise<void> {
    const targetIndex = index + direction;

    if (
      targetIndex < 0 ||
      targetIndex >= videos.length
    ) {
      return;
    }

    const orderedIds = videos.map(
      (video) => video.id,
    );

    [
      orderedIds[index],
      orderedIds[targetIndex],
    ] = [
      orderedIds[targetIndex],
      orderedIds[index],
    ];

    await runAction(() =>
      exerciseMediaRepository.reorderVideos(
        userId,
        exerciseId,
        orderedIds,
      ),
    );
  }

  async function handleRemove(
    mediaId: UUID,
  ): Promise<void> {
    await runAction(async () => {
      if (playingVideoId === mediaId) {
        setPlayingVideoId(null);
      }

      await exerciseMediaRepository.remove(
        userId,
        mediaId,
      );
    });
  }

  function handleTogglePlayer(
    mediaId: UUID,
  ) {
    if (
      actionRef.current ||
      uploadingRef.current
    ) {
      return;
    }

    setPlayingVideoId((currentId) =>
      currentId === mediaId
        ? null
        : mediaId,
    );
  }

  function handleClose() {
    if (
      isBusy ||
      actionRef.current ||
      uploadingRef.current
    ) {
      return;
    }

    setPlayingVideoId(null);

    onClose();
  }

  return (
    <section
      className="exercise-video-manager"
      aria-busy={isBusy}
    >
      <header className="video-manager-header">
        <button
          type="button"
          className="video-management-icon-button"
          aria-label="Вернуться к упражнению"
          disabled={isBusy}
          onClick={handleClose}
        >
          <ArrowLeft size={22} />
        </button>

        <div className="video-manager-title">
          <h1>Управление видео</h1>

          <p>{exerciseName}</p>
        </div>
      </header>

      {!result && (
        <div className="video-manager-empty">
          <LoaderCircle
            size={28}
            className="video-management-spinner"
          />

          <p>Загрузка видео...</p>
        </div>
      )}

      {result?.error && (
        <p
          className="video-management-error"
          role="alert"
        >
          {result.error}
        </p>
      )}

      {result && !result.error && (
        <>
          <VideoUploader
            onUpload={handleUpload}
            onProcessingChange={
              handleProcessingChange
            }
            disabled={
              isProcessing ||
              isLinkFormOpen
            }
          />

          {!isLinkFormOpen ? (
            <button
              type="button"
              className="video-management-button"
              disabled={isBusy}
              onClick={() => {
                setActionError(null);
                setIsLinkFormOpen(true);
              }}
            >
              <Link size={20} />

              Добавить ссылку
            </button>
          ) : (
            <ExternalVideoForm
              disabled={isBusy}
              onSave={handleAddExternalVideo}
              onCancel={() =>
                setIsLinkFormOpen(false)
              }
            />
          )}

          {actionError && (
            <p
              className="video-management-error"
              role="alert"
            >
              {actionError}
            </p>
          )}

          <div className="video-manager-list-header">
            <h2>Видео</h2>

            <span>{videos.length} шт.</span>
          </div>

          {videos.length === 0 ? (
            <div className="video-manager-empty">
              <Film size={36} />

              <strong>
                Видео пока нет
              </strong>

              <p>
                Добавьте видео техники
                выполнения упражнения
                или ссылку на него.
              </p>
            </div>
          ) : (
            <div className="video-manager-list">
              {videos.map((video, index) => (
                <VideoManagementItem
                  key={video.id}
                  video={video}
                  index={index}
                  total={videos.length}
                  isPlaying={
                    playingVideoId === video.id
                  }
                  disabled={
                    isBusy ||
                    isLinkFormOpen
                  }
                  onTogglePlayer={() =>
                    handleTogglePlayer(video.id)
                  }
                  onSaveCaption={(caption) =>
                    handleSaveCaption(
                      video.id,
                      caption,
                    )
                  }
                  onSaveUrl={(externalUrl) =>
                    handleSaveUrl(
                      video.id,
                      externalUrl,
                    )
                  }
                  onMoveUp={() =>
                    handleMove(index, -1)
                  }
                  onMoveDown={() =>
                    handleMove(index, 1)
                  }
                  onRemove={() =>
                    handleRemove(video.id)
                  }
                />
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
