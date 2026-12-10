import {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  OperationQueue,
} from '../operation-queue';

import ActualNumberInput from './ActualNumberInput';

interface Props {
  value: number | null;
  disabled?: boolean;
  onChange: (
    value: number | null,
  ) => Promise<void>;
}

export default function ActualDurationInput({
  value,
  disabled = false,
  onChange,
}: Props) {
  const queueRef = useRef(new OperationQueue());

  const committedRef = useRef(value);
  const observedRef = useRef(value);

  const awaitingConfirmationRef =
    useRef(false);

  const [localValue, setLocalValue] =
    useState(value);

  useEffect(() => {
    observedRef.current = value;

    if (queueRef.current.isPending) {
      return;
    }

    if (
      awaitingConfirmationRef.current &&
      value !== committedRef.current
    ) {
      return;
    }

    awaitingConfirmationRef.current = false;
    committedRef.current = value;
    setLocalValue(value);
  }, [value]);

  const minutes = localValue === null
    ? null
    : Math.floor(localValue / 60);

  const seconds = localValue === null
    ? null
    : localValue % 60;

  function changePart(
    part: 'minutes' | 'seconds',
    next: number | null,
  ): Promise<void> {
    return queueRef.current.enqueue(
      async () => {
        const current = committedRef.current;

        const currentMinutes =
          Math.floor((current ?? 0) / 60);

        const currentSeconds =
          (current ?? 0) % 60;

        const nextMinutes =
          part === 'minutes'
            ? next ?? 0
            : currentMinutes;

        const nextSeconds =
          part === 'seconds'
            ? next ?? 0
            : currentSeconds;

        const duration =
          next === null &&
          nextMinutes === 0 &&
          nextSeconds === 0
            ? null
            : nextMinutes * 60 + nextSeconds;

        await onChange(duration);

        committedRef.current = duration;

        awaitingConfirmationRef.current =
          observedRef.current !== duration;

        setLocalValue(duration);
      },
    );
  }

  return (
    <div className="actual-duration-field">
      <span className="actual-set-section-label">
        Длительность
      </span>

      <div className="actual-duration-fields">
        <ActualNumberInput
          label="Минуты"
          value={minutes}
          min={0}
          integer
          disabled={disabled}
          onChange={next =>
            changePart('minutes', next)
          }
        />

        <ActualNumberInput
          label="Секунды"
          value={seconds}
          min={0}
          max={59}
          integer
          disabled={disabled}
          onChange={next =>
            changePart('seconds', next)
          }
        />
      </div>
    </div>
  );
}
