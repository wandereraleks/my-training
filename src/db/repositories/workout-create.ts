import { WorkoutBlockStatus } from '../../entities/workout/types';
import {
  initializeCardioDistance,
} from '../../entities/workout/cardio-initialization';

import {
  checkWorkoutSourceReadiness,
} from './workout-readiness';

import { db } from '../database';

import type { UUID } from '../../entities/base';

import {
  WorkoutStatus,
} from '../../entities/workout-types';

import {
  ActualSetStatus,
  WorkoutExerciseOrigin,
  WorkoutExerciseStatus,
} from '../../entities/workout/types';

import type {
  Workout,
  WorkoutBlock,
  WorkoutExercise,
  PlannedSet,
  ActualSet,
} from '../../entities/workout/model';

import type {
  CreateWorkoutInput,
} from '../../entities/workout/inputs';

import type {
  WorkoutDetails,
} from '../../entities/workout/read-models';

import {
  assertValidWorkoutDate,
} from '../../entities/workout/workout-date';

import {
  createOwnedEntity,
} from '../../shared/lib/entity';

import {
  workoutTemplateRepository,
} from './workout-template.repository';

import {
  getWorkoutReadTables,
  readWorkoutDetails,
} from './workout-read';

export function getWorkoutCreateTables() {
  return [
    db.userProfiles,
    db.workoutTemplates,
    db.templateVersions,
    db.templateBlocks,
    db.templateExercises,
    db.templateSets,
    db.exercises,
    db.exerciseSetups,
    ...getWorkoutReadTables(),
  ];
}

export function createActualSetFromPlan(
  userId: UUID,
  plannedSet: PlannedSet,
): ActualSet {
  return {
    ...createOwnedEntity(userId),

    workoutExerciseId:
      plannedSet.workoutExerciseId,

    plannedSetId: plannedSet.id,

    setNumber: plannedSet.setNumber,
    roundNumber: plannedSet.roundNumber,
    pairNumber: plannedSet.pairNumber,

    setType: plannedSet.setType,
    side: plannedSet.side,
    intervalPhase: plannedSet.intervalPhase,

    actualWeightKg:
      plannedSet.plannedWeightKg,

    weightUnitCount:
      plannedSet.weightUnitCount,

    actualReps: plannedSet.repsMin,

    actualDurationSec:
      plannedSet.durationSec,

    actualDistanceM:
      plannedSet.distanceM,

    actualSpeedKmh:
      plannedSet.speedKmh,

    actualInclinePct:
      plannedSet.inclinePct,

    status: ActualSetStatus.PENDING,
    completedAt: null,
  };
}

export async function createWorkout(
  userId: UUID,
  input: CreateWorkoutInput,
): Promise<WorkoutDetails> {
  assertValidWorkoutDate(input.workoutDate);

  return db.transaction(
    'rw',
    getWorkoutCreateTables(),
    async () => {
      const user = await db.userProfiles.get(
        userId,
      );

      if (!user) {
        throw new Error(
          'Профиль пользователя не найден.',
        );
      }

      const existingCount = await db.workouts
        .where('[ownerId+workoutDate]')
        .equals([
          userId,
          input.workoutDate,
        ])
        .count();

      if (existingCount > 0) {
        throw new Error(
          'На выбранную дату уже создана тренировка.',
        );
      }

      const source =
        await workoutTemplateRepository
          .getVersionById(
            userId,
            input.templateVersionId,
          );

      if (!source) {
        throw new Error(
          'Версия шаблона не найдена.',
        );
      }

      const readiness =
        await checkWorkoutSourceReadiness(
          userId,
          source,
        );

      if (!readiness.isReady) {
        throw new Error(
          readiness.errors
            .map(issue => issue.message)
            .join(' '),
        );
      }

      const workout: Workout = {
        ...createOwnedEntity(userId),

        templateVersionId:
          source.version.id,

        name: source.version.name,

        workoutType:
          source.version.workoutType,

        workoutDate: input.workoutDate,

        status: WorkoutStatus.PLANNED,

        startedAt: null,
        finishedAt: null,
      };

      const blocks: WorkoutBlock[] = [];

      const exercises: WorkoutExercise[] = [];

      const plannedSets: PlannedSet[] = [];

      const actualSets: ActualSet[] = [];

      for (const sourceBlock of source.blocks) {
        const block: WorkoutBlock = {
          ...createOwnedEntity(userId),

          workoutId: workout.id,

          templateBlockId:
            sourceBlock.block.id,

          name: sourceBlock.block.name,

          blockType:
            sourceBlock.block.blockType,

          sortOrder:
            sourceBlock.block.sortOrder,

          rounds: sourceBlock.block.rounds,

          status:
            sourceBlock.block.blockType === 'STRETCHING' &&
            sourceBlock.exercises.length === 0
              ? WorkoutBlockStatus.PENDING
              : null,

          completedAt: null,
        };

        blocks.push(block);

        for (
          const sourceExercise
          of sourceBlock.exercises
        ) {
          const original =
            sourceExercise.exercise;

          const exercise: WorkoutExercise = {
            ...createOwnedEntity(userId),

            workoutBlockId: block.id,

            templateExerciseId: original.id,

            exerciseId: original.exerciseId,
            setupId: original.setupId,

            exerciseSnapshot: structuredClone(
              original.exerciseSnapshot,
            ),

            setupSnapshot: structuredClone(
              original.setupSnapshot,
            ),

            plannedSortOrder:
              original.sortOrder,

            sortOrder: original.sortOrder,

            origin:
              WorkoutExerciseOrigin.TEMPLATE,

            status:
              WorkoutExerciseStatus.PENDING,
          };

          exercises.push(exercise);

          for (
            const sourceSet
            of sourceExercise.sets
          ) {
            const plannedSet: PlannedSet = {
              ...createOwnedEntity(userId),

              workoutExerciseId: exercise.id,

              templateSetId: sourceSet.id,

              setNumber: sourceSet.setNumber,
              roundNumber: sourceSet.roundNumber,
              pairNumber: sourceSet.pairNumber,

              setType: sourceSet.setType,
              side: sourceSet.side,

              intervalPhase:
                sourceSet.intervalPhase,

              plannedWeightKg:
                sourceSet.plannedWeightKg,

              weightUnitCount:
                sourceSet.weightUnitCount,

              repsMin: sourceSet.repsMin,
              repsMax: sourceSet.repsMax,

              durationSec:
                sourceSet.durationSec,

              distanceM: sourceSet.distanceM,
              speedKmh: sourceSet.speedKmh,
              inclinePct: sourceSet.inclinePct,
            };

            plannedSets.push(plannedSet);

            actualSets.push(
              initializeCardioDistance(
                createActualSetFromPlan(
                  userId,
                  plannedSet,
                ),
                {
                  exercise: exercise.exerciseSnapshot,
                  setup: exercise.setupSnapshot,
                  blockType: block.blockType,
                  rounds: block.rounds,
                },
              ),
            );
          }
        }
      }

      await db.workouts.add(workout);

      await db.workoutBlocks.bulkAdd(blocks);

      await db.workoutExercises.bulkAdd(
        exercises,
      );

      await db.plannedSets.bulkAdd(
        plannedSets,
      );

      await db.actualSets.bulkAdd(
        actualSets,
      );

      return readWorkoutDetails(workout);
    },
  );
}
