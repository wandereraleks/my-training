import {
  useEffect,
  useRef,
  useState,
} from 'react';

import type {
  UUID,
} from '../../../entities/base';

import type {
  WorkoutDetails,
} from '../../../entities/workout/read-models';

import {
  WorkoutStatus,
} from '../../../entities/workout-types';

import {
  assessWorkoutFinish,
  isSameAssessment,
} from '../../../entities/workout/finish-policy';

import type {
  WorkoutFinishAssessment,
} from '../../../entities/workout/finish-policy';

import {
  workoutRepository,
} from '../../../db/repositories/workout.repository';

import {
  flushWorkout,
} from '../../../features/workout-actual-sets/flush-workout';

interface Options {
  userId: UUID;
  details: WorkoutDetails;
  acquireLock: () => boolean;
  releaseLock: () => void;
  onFinished: (details: WorkoutDetails) => void;
}

export function useWorkoutFinish({
  userId,
  details,
  acquireLock,
  releaseLock,
  onFinished,
}: Options) {
  const busyRef = useRef(false);
  const ownsLockRef = useRef(false);
  const releaseLockRef = useRef(releaseLock);

  useEffect(() => {
    releaseLockRef.current = releaseLock;
  }, [releaseLock]);

  useEffect(() => {
    return () => {
      if (ownsLockRef.current && !busyRef.current) {
        ownsLockRef.current = false;
        releaseLockRef.current();
      }
    };
  }, []);

  function unlock() {
    if (!ownsLockRef.current) return;

    ownsLockRef.current = false;
    releaseLock();
  }

  const [isBusy, setIsBusy] = useState(false);

  const [error, setError] = useState('');

  const [assessment, setAssessment] =
    useState<WorkoutFinishAssessment | null>(null);

  async function finish(
    confirmed = false,
  ): Promise<void> {
    if (busyRef.current) return;

    if (!ownsLockRef.current && !acquireLock()) {
      setError(
        'Дождитесь сохранения изменений или закройте диалог редактирования.',
      );
      return;
    }

    ownsLockRef.current = true;
    busyRef.current = true;

    let keepLock = false;
    setIsBusy(true);
    setError('');

    try {
      await flushWorkout(details);

      const latest = await workoutRepository.getById(
        userId,
        details.workout.id,
      );

      if (!latest) {
        throw new Error(
          'Тренировка не найдена.',
        );
      }

      if (
        latest.workout.status !==
          WorkoutStatus.IN_PROGRESS
      ) {
        throw new Error(
          'Тренировка больше не находится в процессе выполнения.',
        );
      }

      const nextAssessment =
        assessWorkoutFinish(latest);

      if (
        nextAssessment.requiresConfirmation &&
        (
          !confirmed ||
          !assessment ||
          !isSameAssessment(
            assessment,
            nextAssessment,
          )
        )
      ) {
        keepLock = true;
        setAssessment(nextAssessment);
        return;
      }

      const finished =
        await workoutRepository.finish(
          userId,
          latest.workout.id,
          {
            expectedAssessment: nextAssessment,
            confirmPartial:
              nextAssessment.requiresConfirmation &&
              confirmed,
          },
        );

      setAssessment(null);
      onFinished(finished);
    } catch (error) {
      setAssessment(null);

      setError(
        error instanceof Error
          ? error.message
          : 'Не удалось завершить тренировку.',
      );
    } finally {
      busyRef.current = false;
      setIsBusy(false);

      if (!keepLock) {
        unlock();
      }
    }
  }

  function cancel() {
    if (busyRef.current) return;

    unlock();
    setAssessment(null);
    setError('');
  }

  return {
    isBusy,
    error,
    assessment,
    isLocked: isBusy || assessment !== null,
    requestFinish: () => finish(false),
    confirmFinish: () => finish(true),
    cancel,
  };
}
