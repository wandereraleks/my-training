
import {
  useState,
} from 'react';

import {
  useLiveQuery,
} from 'dexie-react-hooks';

import {
  Film,
  Video,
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

import ExerciseVideoManager from
  '../video-management/components/ExerciseVideoManager';

import './exercise-videos.css';

interface ExerciseVideoSectionProps {
  exerciseId: UUID;
  exerciseName: string;
}

export default function ExerciseVideoSection({
  exerciseId,
  exerciseName,
}: ExerciseVideoSectionProps) {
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

        const videoCount = media.filter(
          (item) =>
            item.mediaType === MediaType.VIDEO,
        ).length;

        return {
          videoCount,
          error: null,
        };
      } catch (error) {
        return {
          videoCount: 0,
          error:
            error instanceof Error
              ? error.message
              : 'Не удалось загрузить видео',
        };
      }
    },
    [userId, exerciseId],
  );

  if (isManagerOpen) {
    return (
      <ExerciseVideoManager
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
        className="exercise-videos-loading"
        role="status"
      >
        <LoaderCircle
          size={18}
          className="exercise-videos-spinner"
          aria-hidden="true"
        />

        <span>
          Загрузка видео...
        </span>
      </div>
    );
  }

  if (result.error) {
    return (
      <p
        className="exercise-videos-error"
        role="alert"
      >
        {result.error}
      </p>
    );
  }

  const { videoCount } = result;

  const hasVideos = videoCount > 0;

  return (
    <section
      className="exercise-video-section"
      aria-label="Видео упражнения"
    >
      <button
        type="button"
        className={
          'exercise-videos-button' +
          (
            hasVideos
              ? ' exercise-videos-button-filled'
              : ' exercise-videos-button-empty'
          )
        }
        onClick={() =>
          setIsManagerOpen(true)
        }
      >
        {hasVideos ? (
          <Film
            size={26}
            className="exercise-videos-icon"
            aria-hidden="true"
          />
        ) : (
          <Video
            size={26}
            className="exercise-videos-icon"
            aria-hidden="true"
          />
        )}

        <span className="exercise-videos-text">
          <strong>
            {hasVideos
              ? `Видео упражнения (${videoCount})`
              : 'Добавить видео'}
          </strong>

          <span>
            {hasVideos
              ? 'Просмотр и управление видео'
              : 'Из галереи или по ссылке'}
          </span>
        </span>

        <ChevronRight
          size={20}
          className="exercise-videos-chevron"
          aria-hidden="true"
        />
      </button>
    </section>
  );
}
