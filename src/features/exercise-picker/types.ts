
import type {
  Exercise,
} from '../../entities/exercise/model';

import type {
  ActivityType,
} from '../../entities/exercise/types';

export interface ExercisePickerProps {
  exercises: Exercise[];

  preferredActivityType?: ActivityType;

  title?: string;

  isLoading?: boolean;

  error?: string | null;

  disabled?: boolean;

  onSelect: (exercise: Exercise) => void;

  onCancel: () => void;
}
