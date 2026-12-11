import { useRef, useState } from 'react';

import { useUser } from '../../../app/providers/useUser';

import type { UUID } from '../../../entities/base';

import type {
  AddWorkoutExerciseInput,
  ReplaceWorkoutExerciseInput,
  ReorderWorkoutExercisesInput,
} from '../../../entities/workout/inputs';

import { workoutRepository } from
  '../../../db/repositories/workout.repository';

import { workoutSaveRegistry } from
  '../../workout-actual-sets/workout-save-registry';

export function useWorkoutExerciseManagement() {
  const { currentUser } = useUser();

  const busyRef = useRef(false);

  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');

  async function run<T>(
    operation: () => Promise<T>,
  ): Promise<T> {
    if (busyRef.current) {
      throw new Error(
        'Дождитесь завершения предыдущей операции.',
      );
    }

    busyRef.current = true;
    setIsBusy(true);
    setError('');

    try {
      await workoutSaveRegistry.flushAll();

      return await operation();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Не удалось изменить тренировку.',
      );

      throw error;
    } finally {
      busyRef.current = false;
      setIsBusy(false);
    }
  }

  return {
    isBusy,
    error,

    clearError: () => setError(''),

    addExercise: (input: AddWorkoutExerciseInput) =>
      run(() =>
        workoutRepository.addExercise(
          currentUser.id,
          input,
        ),
      ),

    replaceExercise: (
      input: ReplaceWorkoutExerciseInput,
    ) =>
      run(() =>
        workoutRepository.replaceExercise(
          currentUser.id,
          input,
        ),
      ),

    excludeExercise: (exerciseId: UUID) =>
      run(() =>
        workoutRepository.excludeExercise(
          currentUser.id,
          exerciseId,
        ),
      ),

    removeExercise: (exerciseId: UUID) =>
      run(() =>
        workoutRepository.removeManualExercise(
          currentUser.id,
          exerciseId,
        ),
      ),

    reorderExercises: (
      input: ReorderWorkoutExercisesInput,
    ) =>
      run(() =>
        workoutRepository.reorderExercises(
          currentUser.id,
          input,
        ),
      ),
  };
}
