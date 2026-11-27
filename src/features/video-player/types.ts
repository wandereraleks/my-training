
import type {
  UUID,
} from '../../entities/base';

export interface LocalVideoPlayerProps {
  fileId: UUID;
  caption?: string;
  className?: string;
}
