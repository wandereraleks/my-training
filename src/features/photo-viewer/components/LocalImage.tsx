
import {
  useState,
} from 'react';

import {
  ImageOff,
  LoaderCircle,
} from 'lucide-react';

import {
  useMediaUrl,
} from '../hooks/useMediaUrl';

import type {
  LocalImageProps,
} from '../types';

import '../photo-viewer.css';

export default function LocalImage({
  fileId,
  alt,
  className = '',
  loading = 'lazy',
}: LocalImageProps) {
  const {
    url,
    isLoading,
    error,
  } = useMediaUrl(fileId);

  const [
    failedUrl,
    setFailedUrl,
  ] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="local-image-placeholder">
        <LoaderCircle
          size={24}
          className="local-image-spinner"
        />

        <span>
          Загрузка фотографии
        </span>
      </div>
    );
  }

  if (
    error ||
    !url ||
    failedUrl === url
  ) {
    return (
      <div className="local-image-placeholder">
        <ImageOff size={28} />

        <span>
          {error ??
            'Не удалось открыть фотографию'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={alt}
      className={`local-image ${className}`}
      loading={loading}
      decoding="async"
      draggable={false}
      onError={() => setFailedUrl(url)}
    />
  );
}
