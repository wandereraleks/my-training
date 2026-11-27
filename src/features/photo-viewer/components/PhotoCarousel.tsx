
import {
  useCallback,
  useRef,
  useState,
} from 'react';

import {
  Maximize,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

import LocalImage from './LocalImage';

import PhotoViewer from './PhotoViewer';

import type {
  PhotoCarouselProps,
} from '../types';

import '../photo-viewer.css';

export default function PhotoCarousel({
  photos,
}: PhotoCarouselProps) {
  const trackRef =
    useRef<HTMLDivElement>(null);

  const [activeIndex, setActiveIndex] =
    useState(0);

  const [viewerIndex, setViewerIndex] =
    useState<number | null>(null);

  const currentIndex = Math.max(
    0,
    Math.min(
      activeIndex,
      photos.length - 1,
    ),
  );

  const closeViewer = useCallback(() => {
    setViewerIndex(null);
  }, []);

  function handleScroll(): void {
    const track = trackRef.current;

    if (!track || track.clientWidth === 0) {
      return;
    }

    const nextIndex = Math.round(
      track.scrollLeft /
        track.clientWidth,
    );

    setActiveIndex(
      Math.max(
        0,
        Math.min(
          nextIndex,
          photos.length - 1,
        ),
      ),
    );
  }

  function goToPhoto(index: number): void {
    const track = trackRef.current;

    if (
      !track ||
      index < 0 ||
      index >= photos.length
    ) {
      return;
    }

    const reduceMotion =
      window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches;

    track.scrollTo({
      left: index * track.clientWidth,
      behavior:
        reduceMotion ? 'auto' : 'smooth',
    });
  }

  if (photos.length === 0) {
    return null;
  }

  const currentPhoto =
    photos[currentIndex];

  return (
    <section
      className="photo-carousel"
      aria-label="Фотографии"
    >
      <div className="photo-carousel-frame">
        <div
          ref={trackRef}
          className="photo-carousel-track"
          onScroll={handleScroll}
        >
          {photos.map((photo, index) => (
            <button
              type="button"
              key={photo.id}
              className="photo-carousel-slide"
              aria-label={
                `Открыть фотографию ${index + 1}`
              }
              onClick={() =>
                setViewerIndex(index)
              }
            >
              {Math.abs(
                index - currentIndex,
              ) <= 2 && (
                <LocalImage
                  fileId={photo.fileId}
                  alt={
                    photo.caption ||
                    `Фотография ${index + 1}`
                  }
                  className="photo-carousel-image"
                  loading={
                    index === currentIndex
                      ? 'eager'
                      : 'lazy'
                  }
                />
              )}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="photo-carousel-expand"
          aria-label="Полноэкранный просмотр"
          onClick={() =>
            setViewerIndex(currentIndex)
          }
        >
          <Maximize size={20} />
        </button>

        {photos.length > 1 && (
          <>
            <span className="photo-carousel-counter">
              {currentIndex + 1}/{photos.length}
            </span>

            <button
              type="button"
              className="photo-carousel-arrow photo-carousel-arrow-left"
              aria-label="Предыдущая фотография"
              disabled={currentIndex === 0}
              onClick={() =>
                goToPhoto(currentIndex - 1)
              }
            >
              <ChevronLeft size={22} />
            </button>

            <button
              type="button"
              className="photo-carousel-arrow photo-carousel-arrow-right"
              aria-label="Следующая фотография"
              disabled={
                currentIndex ===
                photos.length - 1
              }
              onClick={() =>
                goToPhoto(currentIndex + 1)
              }
            >
              <ChevronRight size={22} />
            </button>
          </>
        )}
      </div>

      {photos.length > 1 && (
        <div className="photo-carousel-dots">
          {photos.map((photo, index) => (
            <button
              type="button"
              key={photo.id}
              className={
                index === currentIndex
                  ? 'photo-carousel-dot active'
                  : 'photo-carousel-dot'
              }
              aria-label={
                `Перейти к фотографии ${index + 1}`
              }
              aria-current={
                index === currentIndex
                  ? 'true'
                  : undefined
              }
              onClick={() =>
                goToPhoto(index)
              }
            >
              <span />
            </button>
          ))}
        </div>
      )}

      {currentPhoto?.caption && (
        <p className="photo-carousel-caption">
          {currentPhoto.caption}
        </p>
      )}

      {viewerIndex !== null && (
        <PhotoViewer
          photos={photos}
          initialIndex={viewerIndex}
          onClose={closeViewer}
        />
      )}
    </section>
  );
}
