
import type {
  UUID,
} from '../../entities/base';

export interface PhotoItem {
  id: UUID;
  fileId: UUID;
  thumbnailId?: UUID | null;
  caption: string;
}

export interface PhotoCarouselProps {
  photos: PhotoItem[];
}

export interface PhotoViewerProps {
  photos: PhotoItem[];
  initialIndex: number;
  onClose: () => void;
}

export interface LocalImageProps {
  fileId: UUID;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}
