import {
  finishWorkout,
} from './workout-finish';

import type {
  FinishWorkoutInput,
} from '../../entities/workout/inputs';

import type {
  AddWorkoutExerciseInput,
  ReplaceWorkoutExerciseInput,
  ReorderWorkoutExercisesInput,
} from '../../entities/workout/inputs';

import {
  addWorkoutExercise,
  replaceWorkoutExercise,
  excludeWorkoutExercise,
  removeManualWorkoutExercise,
  reorderWorkoutExercises,
} from './workout-exercise-management';

import {
  setWorkoutBlockStatus,
} from './workout-block-status';

import {
  WorkoutBlockStatus,
} from '../../entities/workout/types';

import {
  addExtraActualSet,
  removeExtraActualSet,
} from './workout-extra-set';

import type {
  AddActualSetInput as ExtraActualSetInput,
} from '../../entities/workout/inputs';

import type {
  ActualSet as ExtraActualSet,
} from '../../entities/workout/model';

import { setActualSetStatus } from './workout-actual-set-status';
import {
  updateActualSet,
} from './workout-actual-set-update';

import type {
  ActualSet as WorkoutActualSet,
} from '../../entities/workout/model';

import type {
  UpdateActualSetInput as ActualSetUpdateInput,
} from '../../entities/workout/inputs';

import { startWorkout } from './workout-start';
import { db } from '../database';

import type { UUID } from '../../entities/base';

import {
  WorkoutStatus,
} from '../../entities/workout-types';

import type {
  WorkoutDetails,
  WorkoutListItem,
} from '../../entities/workout/read-models';

import {
  getWorkoutReadTables,
  readWorkoutDetails,
  readWorkoutById,
  toWorkoutListItem,
} from './workout-read';

import type {
  CreateWorkoutInput,
} from '../../entities/workout/inputs';

import {
  createWorkout,
} from './workout-create';

import type {
  TemplateReadinessResult,
} from '../../entities/workout-template/readiness.types';

import {
  getWorkoutTemplateReadiness,
} from './workout-readiness';

export interface WorkoutListOptions {
  dateFrom?: string;
  dateTo?: string;
  status?: WorkoutStatus;
}

export class WorkoutRepository {

  async addExercise(
    userId: UUID,
    input: AddWorkoutExerciseInput,
  ) {
    return addWorkoutExercise(userId, input);
  }

  async replaceExercise(
    userId: UUID,
    input: ReplaceWorkoutExerciseInput,
  ) {
    return replaceWorkoutExercise(userId, input);
  }

  async excludeExercise(
    userId: UUID,
    workoutExerciseId: UUID,
  ) {
    return excludeWorkoutExercise(
      userId,
      workoutExerciseId,
    );
  }

  async removeManualExercise(
    userId: UUID,
    workoutExerciseId: UUID,
  ) {
    return removeManualWorkoutExercise(
      userId,
      workoutExerciseId,
    );
  }

  async reorderExercises(
    userId: UUID,
    input: ReorderWorkoutExercisesInput,
  ) {
    return reorderWorkoutExercises(userId, input);
  }


  async completeBlock(
    userId: UUID,
    blockId: UUID,
  ) {
    return setWorkoutBlockStatus(
      userId,
      blockId,
      WorkoutBlockStatus.COMPLETED,
    );
  }

  async skipBlock(
    userId: UUID,
    blockId: UUID,
  ) {
    return setWorkoutBlockStatus(
      userId,
      blockId,
      WorkoutBlockStatus.SKIPPED,
    );
  }

  async resetBlockStatus(
    userId: UUID,
    blockId: UUID,
  ) {
    return setWorkoutBlockStatus(
      userId,
      blockId,
      WorkoutBlockStatus.PENDING,
    );
  }


  async addActualSet(
    userId: UUID,
    input: ExtraActualSetInput,
  ): Promise<ExtraActualSet> {
    return addExtraActualSet(userId, input);
  }

  async removeActualSet(
    userId: UUID,
    actualSetId: UUID,
  ): Promise<void> {
    return removeExtraActualSet(
      userId,
      actualSetId,
    );
  }


  async completeActualSet(
    userId: UUID,
    actualSetId: UUID,
  ) {
    return setActualSetStatus(
      userId,
      actualSetId,
      'COMPLETED',
    );
  }

  async skipActualSet(
    userId: UUID,
    actualSetId: UUID,
  ) {
    return setActualSetStatus(
      userId,
      actualSetId,
      'SKIPPED',
    );
  }

  async resetActualSetStatus(
    userId: UUID,
    actualSetId: UUID,
  ) {
    return setActualSetStatus(
      userId,
      actualSetId,
      'PENDING',
    );
  }


  async updateActualSet(
    userId: UUID,
    actualSetId: UUID,
    input: ActualSetUpdateInput,
  ): Promise<WorkoutActualSet> {
    return updateActualSet(
      userId,
      actualSetId,
      input,
    );
  }


  async finish(
    userId: UUID,
    workoutId: UUID,
    input: FinishWorkoutInput = {},
  ): Promise<WorkoutDetails> {
    return finishWorkout(
      userId,
      workoutId,
      input,
    );
  }

  async start(
    userId: UUID,
    workoutId: UUID,
  ): Promise<WorkoutDetails> {
    return startWorkout(userId, workoutId);
  }

  async checkTemplateReadiness(
    userId: UUID,
    templateVersionId: UUID,
  ): Promise<TemplateReadinessResult> {
    return getWorkoutTemplateReadiness(
      userId,
      templateVersionId,
    );
  }


  async create(
    userId: UUID,
    input: CreateWorkoutInput,
  ): Promise<WorkoutDetails> {
    return createWorkout(userId, input);
  }


  async getAll(
    userId: UUID,
    options: WorkoutListOptions = {},
  ): Promise<WorkoutListItem[]> {
    return db.transaction(
      'r',
      getWorkoutReadTables(),
      async () => {
        const workouts = await db.workouts
          .where('ownerId')
          .equals(userId)
          .toArray();

        const filtered = workouts
          .filter(workout => {
            if (
              options.dateFrom &&
              workout.workoutDate < options.dateFrom
            ) {
              return false;
            }

            if (
              options.dateTo &&
              workout.workoutDate > options.dateTo
            ) {
              return false;
            }

            if (
              options.status &&
              workout.status !== options.status
            ) {
              return false;
            }

            return true;
          })
          .sort((a, b) =>
            b.workoutDate.localeCompare(a.workoutDate) ||
            b.createdAt.localeCompare(a.createdAt),
          );

        const result: WorkoutListItem[] = [];

        for (const workout of filtered) {
          const details =
            await readWorkoutDetails(workout);

          result.push(toWorkoutListItem(details));
        }

        return result;
      },
    );
  }

  async getById(
    userId: UUID,
    workoutId: UUID,
  ): Promise<WorkoutDetails | undefined> {
    return readWorkoutById(userId, workoutId);
  }

  async getByDate(
    userId: UUID,
    workoutDate: string,
  ): Promise<WorkoutDetails | undefined> {
    return db.transaction(
      'r',
      getWorkoutReadTables(),
      async () => {
        const workouts = await db.workouts
          .where('[ownerId+workoutDate]')
          .equals([userId, workoutDate])
          .toArray();

        if (workouts.length > 1) {
          throw new Error(
            'На выбранную дату найдено несколько тренировок.',
          );
        }

        const workout = workouts[0];

        return workout
          ? readWorkoutDetails(workout)
          : undefined;
      },
    );
  }

  async getActive(
    userId: UUID,
  ): Promise<WorkoutDetails | undefined> {
    return db.transaction(
      'r',
      getWorkoutReadTables(),
      async () => {
        const workouts = await db.workouts
          .where('[ownerId+status]')
          .equals([
            userId,
            WorkoutStatus.IN_PROGRESS,
          ])
          .toArray();

        if (workouts.length > 1) {
          throw new Error(
            'Найдено несколько активных тренировок.',
          );
        }

        const workout = workouts[0];

        return workout
          ? readWorkoutDetails(workout)
          : undefined;
      },
    );
  }
}

export const workoutRepository =
  new WorkoutRepository();
