
import {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  createPortal,
} from 'react-dom';

import {
  X,
  ZoomIn,
} from 'lucide-react';

import {
  Swiper,
  SwiperSlide,
} from 'swiper/react';

import {
  Zoom,
  Navigation,
  Keyboard,
  A11y,
} from 'swiper/modules';

import type {
  Swiper as SwiperInstance,
} from 'swiper';

import LocalImage from './LocalImage';

import type {
  PhotoViewerProps,
} from '../types';

import 'swiper/css';
import 'swiper/css/zoom';
import 'swiper/css/navigation';

import '../photo-viewer.css';

export default function PhotoViewer({
  photos,
  initialIndex,
  onClose,
}: PhotoViewerProps) {
  const safeInitialIndex = Math.max(
    0,
    Math.min(
      initialIndex,
      photos.length - 1,
    ),
  );

  const [activeIndex, setActiveIndex] =
    useState(safeInitialIndex);

  const closeButtonRef =
    useRef<HTMLButtonElement>(null);

  const swiperRef =
    useRef<SwiperInstance | null>(null);

  useEffect(() => {
    const previousOverflow =
      document.body.style.overflow;

    const previousFocus =
      document.activeElement;

    document.body.style.overflow =
      'hidden';

    closeButtonRef.current?.focus();

    function handleKeyDown(
      event: KeyboardEvent,
    ) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener(
      'keydown',
      handleKeyDown,
    );

    return () => {
      document.body.style.overflow =
        previousOverflow;

      window.removeEventListener(
        'keydown',
        handleKeyDown,
      );

      if (
        previousFocus instanceof HTMLElement
      ) {
        previousFocus.focus();
      }
    };
  }, [onClose]);

  const currentPhoto =
    photos[activeIndex];

  if (photos.length === 0) {
    return null;
  }

  return createPortal(
    <div
      className="photo-viewer-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Просмотр фотографий"
    >
      <header className="photo-viewer-header">
        <button
          type="button"
          ref={closeButtonRef}
          className="photo-viewer-icon-button"
          aria-label="Закрыть просмотр"
          onClick={onClose}
        >
          <X size={26} />
        </button>

        <span className="photo-viewer-counter">
          {activeIndex + 1} / {photos.length}
        </span>

        <button
          type="button"
          className="photo-viewer-icon-button"
          aria-label="Изменить масштаб"
          onClick={() => {
            const zoom =
              swiperRef.current?.zoom;

            if (!zoom) {
              return;
            }

            if (zoom.scale > 1) {
              zoom.out();
            } else {
              zoom.in();
            }
          }}
        >
          <ZoomIn size={24} />
        </button>
      </header>

      <div className="photo-viewer-content">
        <Swiper
          modules={[
            Zoom,
            Navigation,
            Keyboard,
            A11y,
          ]}
          initialSlide={safeInitialIndex}
          slidesPerView={1}
          spaceBetween={16}
          zoom={{
            maxRatio: 4,
            minRatio: 1,
            toggle: true,
          }}
          navigation={photos.length > 1}
          keyboard={{
            enabled: true,
          }}
          onSwiper={(swiper) => {
            swiperRef.current = swiper;
          }}
          onSlideChange={(swiper) => {
            setActiveIndex(
              swiper.activeIndex,
            );
          }}
          className="photo-viewer-swiper"
        >
          {photos.map((photo, index) => (
            <SwiperSlide key={photo.id}>
              <div className="swiper-zoom-container">
                {Math.abs(
                  index - activeIndex,
                ) <= 1 && (
                  <LocalImage
                    fileId={photo.fileId}
                    alt={
                      photo.caption ||
                      `Фотография ${index + 1}`
                    }
                    loading="eager"
                    className="photo-viewer-image"
                  />
                )}
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>

      <footer className="photo-viewer-footer">
        {currentPhoto?.caption && (
          <p className="photo-viewer-caption">
            {currentPhoto.caption}
          </p>
        )}

        <p className="photo-viewer-hint">
          Разведите пальцы для увеличения
          или нажмите дважды
        </p>
      </footer>
    </div>,
    document.body,
  );
}
