
import SetNumberInput from './SetNumberInput';

type DistanceInputProps = {
  value: number | null;
  disabled?: boolean;
  onChange: (value: number | null) => void;
};

export default function DistanceInput({
  value,
  disabled = false,
  onChange,
}: DistanceInputProps) {
  return (
    <SetNumberInput
      label="Дистанция, км"
      value={
        value === null
          ? null
          : value / 1000
      }
      min={0}
      disabled={disabled}
      placeholder="Не задана"
      hint={
        value === null
          ? undefined
          : `В метрах: ${value}`
      }
      onChange={next => {
        if (next === null) {
          onChange(null);
          return;
        }

        const meters = next * 1000;

        if (Number.isFinite(meters)) {
          onChange(meters);
        }
      }}
    />
  );
}
