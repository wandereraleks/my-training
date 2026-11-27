
import {
  useState,
} from 'react';

import {
  useLiveQuery,
} from 'dexie-react-hooks';

import {
  ImagePlus,
  Images,
  ChevronRight,
  LoaderCircle,
} from 'lucide-react';

import {
  useUser,
} from '../../app/providers/useUser';

import type {
  UUID,
} from '../../entities/base';

import {
  MediaType,
} from '../../entities/exercise/types';

import {
  exerciseMediaRepository,
} from '../../db/repositories/exercise-media.repository';

import type {
  PhotoItem,
} from '../photo-viewer/types';

import PhotoCarousel from
  '../photo-viewer/components/PhotoCarousel';

import ExercisePhotoManager from
  '../photo-management/components/ExercisePhotoManager';

import './exercise-photos.css';

interface ExercisePhotoSectionProps {
  exerciseId: UUID;
  exerciseName: string;
}

export default function ExercisePhotoSection({
  exerciseId,
  exerciseName,
}: ExercisePhotoSectionProps) {
  const { currentUser } = useUser();

  const userId = currentUser.id;

  const [isManagerOpen, setIsManagerOpen] =
    useState(false);

  const result = useLiveQuery(
    async () => {
      try {
        const media =
          await exerciseMediaRepository.getAll(
            userId,
            exerciseId,
          );

        const photos: PhotoItem[] = media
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

  if (isManagerOpen) {
    return (
      <ExercisePhotoManager
        exerciseId={exerciseId}
        exerciseName={exerciseName}
        onClose={() =>
          setIsManagerOpen(false)
        }
      />
    );
  }

  if (!result) {
    return (
      <div
        className="exercise-photos-loading"
        role="status"
      >
        <LoaderCircle
          size={18}
          className="local-image-spinner"
        />

        <span>
          Загрузка фотографий...
        </span>
      </div>
    );
  }

  if (result.error) {
    return (
      <p
        className="exercise-photos-error"
        role="alert"
      >
        {result.error}
      </p>
    );
  }

  const photos = result.photos;

  return (
    <section
      className="exercise-photo-section"
      aria-label="Фотографии упражнения"
    >
      {photos.length === 0 ? (
        <button
          type="button"
          className="exercise-photos-add"
          onClick={() =>
            setIsManagerOpen(true)
          }
        >
          <ImagePlus
            size={26}
            className="exercise-photos-add-icon"
          />

          <span className="exercise-photos-add-text">
            <strong>
              Добавить фотографии
            </strong>

            <span>
              Техника выполнения упражнения
            </span>
          </span>

          <ChevronRight size={20} />
        </button>
      ) : (
        <>
          <PhotoCarousel
            photos={photos}
          />

          <button
            type="button"
            className="exercise-photos-manage"
            onClick={() =>
              setIsManagerOpen(true)
            }
          >
            <Images size={18} />

            <span>
              Управление фотографиями
            </span>
          </button>
        </>
      )}
    </section>
  );
}
