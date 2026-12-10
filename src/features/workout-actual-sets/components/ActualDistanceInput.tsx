import {
  distanceMToKm,
  distanceKmToM,
} from '../../../entities/workout/cardio-calculation';

import ActualNumberInput from './ActualNumberInput';

interface Props {
  value: number | null;
  disabled?: boolean;
  onChange: (
    value: number | null,
  ) => Promise<void>;
}

export default function ActualDistanceInput({
  value,
  disabled = false,
  onChange,
}: Props) {
  return (
    <ActualNumberInput
      label="Дистанция, км"
      value={distanceMToKm(value)}
      min={0}
      step={0.1}
      disabled={disabled}
      onChange={next =>
        onChange(distanceKmToM(next))
      }
    />
  );
}
