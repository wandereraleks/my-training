import { useRef, useState } from 'react';

import { Play } from 'lucide-react';

import type {
  UUID,
} from '../../../entities/base';

import {
  workoutRepository,
} from '../../../db/repositories/workout.repository';

interface Props {
  userId: UUID;
  workoutId: UUID;
}

export function WorkoutStartButton({
  userId,
  workoutId,
}: Props) {
  const [isStarting, setIsStarting] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const startingRef = useRef(false);

  async function handleStart() {
    if (startingRef.current) {
      return;
    }

    startingRef.current = true;
    setIsStarting(true);
    setError(null);

    try {
      await workoutRepository.start(
        userId,
        workoutId,
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Не удалось начать тренировку.',
      );
    } finally {
      startingRef.current = false;
      setIsStarting(false);
    }
  }

  return (
    <div className="workout-start">
      {error && (
        <p
          role="alert"
          className="workout-operation-error"
        >
          {error}
        </p>
      )}

      <button
        type="button"
        className="workout-primary-button"
        disabled={isStarting}
        onClick={handleStart}
      >
        <Play size={20} />

        {isStarting
          ? 'Начинаем тренировку...'
          : 'Начать тренировку'}
      </button>
    </div>
  );
}
