
import {
  useState,
} from 'react';

import type {
  ReactNode,
} from 'react';

import type {
  UUID,
} from '../../../entities/base';

import {
  useMediaUrl,
} from '../../../features/photo-viewer/hooks/useMediaUrl';

interface ExerciseThumbnailProps {
  fileId: UUID | null;
  exerciseName: string;
  fallback: ReactNode;
}

interface ExerciseThumbnailImageProps {
  fileId: UUID;
  exerciseName: string;
  fallback: ReactNode;
}

function ExerciseThumbnailImage({
  fileId,
  exerciseName,
  fallback,
}: ExerciseThumbnailImageProps) {
  const {
    url,
    isLoading,
    error,
  } = useMediaUrl(fileId);

  const [
    failedUrl,
    setFailedUrl,
  ] = useState<string | null>(null);

  if (
    isLoading ||
    error ||
    !url ||
    failedUrl === url
  ) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={url}
      alt={exerciseName}
      className="exercise-thumbnail-image"
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setFailedUrl(url)}
    />
  );
}

export default function ExerciseThumbnail({
  fileId,
  exerciseName,
  fallback,
}: ExerciseThumbnailProps) {
  return (
    <div className="exercise-thumbnail">
      {fileId ? (
        <ExerciseThumbnailImage
          key={fileId}
          fileId={fileId}
          exerciseName={exerciseName}
          fallback={fallback}
        />
      ) : (
        fallback
      )}
    </div>
  );
}
