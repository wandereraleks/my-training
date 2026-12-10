
import {
  ActivityType,
  LoadType,
} from '../../../entities/exercise/types';

import type { TemplateSetInput } from '../../../entities/workout-template/inputs';

import type { SetContext } from '../types';

import StrengthSetFields from './StrengthSetFields';
import CardioSetFields from './CardioSetFields';
import StretchingSetFields from './StretchingSetFields';

type SetFieldsProps = {
  set: TemplateSetInput;
  context: SetContext;
  disabled?: boolean;
  onChange: (
    patch: Partial<
      Omit<
        TemplateSetInput,
        | 'side'
        | 'pairNumber'
        | 'roundNumber'
        | 'setType'
        | 'intervalPhase'
      >
    >,
  ) => void;
};

export default function SetFields({
  set,
  context,
  disabled = false,
  onChange,
}: SetFieldsProps) {
  const { exercise } = context;

  const props = {
    set,
    context,
    disabled,
    onChange,
  };

  if (
    exercise.activityType === ActivityType.CARDIO ||
    exercise.loadType === LoadType.DISTANCE
  ) {
    return <CardioSetFields {...props} />;
  }

  if (
    exercise.activityType === ActivityType.STRETCHING ||
    exercise.activityType === ActivityType.MOBILITY
  ) {
    return <StretchingSetFields {...props} />;
  }

  return <StrengthSetFields {...props} />;
}
