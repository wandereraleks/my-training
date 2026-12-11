import type {
  AddWorkoutExerciseInput,
  ReplaceWorkoutExerciseInput,
} from '../../entities/workout/inputs';

import type {
  ActualSet,
} from '../../entities/workout/model';

import {
  WorkoutExerciseOrigin,
} from '../../entities/workout/types';

import {
  ExerciseSide,
  SetType,
  IntervalPhase,
} from '../../entities/workout-template/types';

import {
  initializeCardioDistance,
} from '../../entities/workout/cardio-initialization';

import {
  getActualSetFieldVisibility,
} from '../../entities/workout/actual-set-fields';

import {
  createOwnedEntity,
} from '../../shared/lib/entity';

import {
  isRoundBlock,
} from '../../features/template-blocks/block.config';

import { db } from '../database';

import type { UUID } from '../../entities/base';

import type {
  WorkoutExercise,
} from '../../entities/workout/model';

import {
  WorkoutExerciseStatus,
  ActualSetStatus,
} from '../../entities/workout/types';

import {
  createExerciseSnapshot,
  createSetupSnapshot,
} from '../../entities/workout-template/snapshot.factory';

import { now } from '../../shared/lib/entity';

import { getWorkoutReadTables } from './workout-read';

import {
  assertWorkoutIsEditable,
} from './actual-set-context';

export function getExerciseManagementTables() {
  return [
    ...getWorkoutReadTables(),
    db.exercises,
    db.exerciseSetups,
    db.equipment,
  ];
}

export async function getEditableBlockContext(
  userId: UUID,
  blockId: UUID,
) {
  const block = await db.workoutBlocks.get(blockId);

  if (!block || block.ownerId !== userId) {
    throw new Error('Блок не найден.');
  }

  const workout = await db.workouts.get(
    block.workoutId,
  );

  if (!workout || workout.ownerId !== userId) {
    throw new Error('Тренировка не найдена.');
  }

  assertWorkoutIsEditable(workout);

  return { block, workout };
}

export async function getEditableExerciseContext(
  userId: UUID,
  workoutExerciseId: UUID,
) {
  const exercise = await db.workoutExercises.get(
    workoutExerciseId,
  );

  if (!exercise || exercise.ownerId !== userId) {
    throw new Error('Упражнение не найдено.');
  }

  const context = await getEditableBlockContext(
    userId,
    exercise.workoutBlockId,
  );

  const actualSets = await db.actualSets
    .where('workoutExerciseId')
    .equals(exercise.id)
    .toArray();

  const plannedSets = await db.plannedSets
    .where('workoutExerciseId')
    .equals(exercise.id)
    .toArray();

  if (
    [...actualSets, ...plannedSets].some(
      set => set.ownerId !== userId,
    )
  ) {
    throw new Error(
      'Нарушена принадлежность подходов.',
    );
  }

  return {
    ...context,
    exercise,
    actualSets,
    plannedSets,
  };
}

export function assertExerciseIsActive(
  exercise: WorkoutExercise,
) {
  if (
    exercise.status === WorkoutExerciseStatus.EXCLUDED ||
    exercise.status === WorkoutExerciseStatus.REPLACED
  ) {
    throw new Error(
      'Упражнение больше не участвует в тренировке.',
    );
  }
}

export function assertExerciseHasNoCompletedSets(
  context: Awaited<
    ReturnType<typeof getEditableExerciseContext>
  >,
) {
  if (
    context.actualSets.some(
      set => set.status === ActualSetStatus.COMPLETED,
    )
  ) {
    throw new Error(
      'У упражнения уже есть выполненные подходы.',
    );
  }
}

export async function loadExerciseSnapshots(
  userId: UUID,
  exerciseId: UUID,
  setupId: UUID | null,
) {
  const exercise = await db.exercises.get(exerciseId);

  if (
    !exercise ||
    exercise.ownerId !== userId ||
    exercise.isArchived
  ) {
    throw new Error('Упражнение недоступно.');
  }

  const exerciseSnapshot =
    createExerciseSnapshot(exercise);

  if (setupId === null) {
    return {
      exerciseSnapshot,
      setupSnapshot: null,
    };
  }

  const setup = await db.exerciseSetups.get(setupId);

  if (
    !setup ||
    setup.ownerId !== userId ||
    setup.exerciseId !== exerciseId ||
    setup.isArchived
  ) {
    throw new Error(
      'Настройка тренажёра недоступна.',
    );
  }

  const equipment = setup.equipmentId
    ? await db.equipment.get(setup.equipmentId)
    : null;

  if (
    setup.equipmentId !== null &&
    (!equipment || equipment.ownerId !== userId)
  ) {
    throw new Error('Оборудование не найдено.');
  }

  return {
    exerciseSnapshot,
    setupSnapshot: createSetupSnapshot(
      setup,
      equipment ?? null,
    ),
  };
}

export async function touchWorkout(
  userId: UUID,
  workoutId: UUID,
) {
  await db.workouts.update(workoutId, {
    updatedAt: now(),
    updatedBy: userId,
  });
}

export async function excludeWorkoutExercise(
  userId: UUID,
  workoutExerciseId: UUID,
): Promise<void> {
  return db.transaction(
    'rw',
    getExerciseManagementTables(),
    async () => {
      const context = await getEditableExerciseContext(
        userId,
        workoutExerciseId,
      );

      assertExerciseIsActive(context.exercise);
      assertExerciseHasNoCompletedSets(context);

      const timestamp = now();

      for (const set of context.actualSets) {
        if (set.status === ActualSetStatus.PENDING) {
          await db.actualSets.update(set.id, {
            status: ActualSetStatus.SKIPPED,
            completedAt: null,
            updatedAt: timestamp,
            updatedBy: userId,
          });
        }
      }

      await db.workoutExercises.update(
        context.exercise.id,
        {
          status: WorkoutExerciseStatus.EXCLUDED,
          updatedAt: timestamp,
          updatedBy: userId,
        },
      );

      await touchWorkout(userId, context.workout.id);
    },
  );
}

export async function removeManualWorkoutExercise(
  userId: UUID,
  workoutExerciseId: UUID,
): Promise<void> {
  return db.transaction(
    'rw',
    getExerciseManagementTables(),
    async () => {
      const context = await getEditableExerciseContext(
        userId,
        workoutExerciseId,
      );

      if (
        context.exercise.origin !== 'MANUAL' ||
        context.plannedSets.length > 0 ||
        context.actualSets.some(
          set => set.plannedSetId !== null,
        )
      ) {
        throw new Error(
          'Удалить можно только внеплановое упражнение.',
        );
      }

      assertExerciseHasNoCompletedSets(context);

      const replacements = await db.exerciseReplacements
        .where('originalExerciseId')
        .equals(workoutExerciseId)
        .count();

      if (replacements > 0) {
        throw new Error(
          'Упражнение связано с заменой.',
        );
      }

      await db.actualSets.bulkDelete(
        context.actualSets.map(set => set.id),
      );

      await db.workoutExercises.delete(
        context.exercise.id,
      );

      await touchWorkout(userId, context.workout.id);
    },
  );
}

export async function reorderWorkoutExercises(
  userId: UUID,
  input: {
    workoutBlockId: UUID;
    workoutExerciseIds: UUID[];
  },
): Promise<void> {
  return db.transaction(
    'rw',
    getExerciseManagementTables(),
    async () => {
      const { workout, block } =
        await getEditableBlockContext(
          userId,
          input.workoutBlockId,
        );

      const exercises = await db.workoutExercises
        .where('workoutBlockId')
        .equals(block.id)
        .toArray();

      if (
        exercises.some(
          exercise => exercise.ownerId !== userId,
        )
      ) {
        throw new Error(
          'Нарушена принадлежность упражнений.',
        );
      }

      const ids = input.workoutExerciseIds;
      const existingIds = new Set(
        exercises.map(exercise => exercise.id),
      );

      if (
        ids.length !== exercises.length ||
        new Set(ids).size !== ids.length ||
        ids.some(id => !existingIds.has(id))
      ) {
        throw new Error(
          'Некорректный порядок упражнений.',
        );
      }

      const timestamp = now();

      for (const [index, id] of ids.entries()) {
        await db.workoutExercises.update(id, {
          sortOrder: index + 1,
          updatedAt: timestamp,
          updatedBy: userId,
        });
      }

      await touchWorkout(userId, workout.id);
    },
  );
}

export async function addWorkoutExercise(
  userId: UUID,
  input: AddWorkoutExerciseInput,
): Promise<WorkoutExercise> {
  return db.transaction(
    'rw',
    getExerciseManagementTables(),
    async () => {
      const { block, workout } =
        await getEditableBlockContext(
          userId,
          input.workoutBlockId,
        );

      if (
        block.blockType === 'STRETCHING' &&
        block.status !== null
      ) {
        throw new Error(
          'В самостоятельный блок растяжки нельзя добавить упражнение.',
        );
      }

      const snapshots = await loadExerciseSnapshots(
        userId,
        input.exerciseId,
        input.setupId,
      );

      const existing = await db.workoutExercises
        .where('workoutBlockId')
        .equals(block.id)
        .toArray();

      if (existing.some(item => item.ownerId !== userId)) {
        throw new Error(
          'Нарушена принадлежность упражнений.',
        );
      }

      const rounds: Array<number | null> = [];

      if (isRoundBlock(block.blockType)) {
        const firstRound = input.roundNumber;

        if (
          firstRound == null ||
          !Number.isInteger(firstRound) ||
          firstRound < 1 ||
          firstRound > block.rounds
        ) {
          throw new Error('Некорректный номер раунда.');
        }

        for (
          let round = firstRound;
          round <= block.rounds;
          round++
        ) {
          rounds.push(round);
        }
      } else {
        if (input.roundNumber != null) {
          throw new Error(
            'В этом блоке раунды не предусмотрены.',
          );
        }

        rounds.push(null);
      }

      const exercise: WorkoutExercise = {
        ...createOwnedEntity(userId),

        workoutBlockId: block.id,
        templateExerciseId: null,

        exerciseId: input.exerciseId,
        setupId: input.setupId,

        ...snapshots,

        plannedSortOrder: null,
        sortOrder: Math.max(
          0,
          ...existing.map(item => item.sortOrder),
        ) + 1,

        origin: WorkoutExerciseOrigin.MANUAL,
        status: WorkoutExerciseStatus.PENDING,
      };

      const sides = exercise.exerciseSnapshot.isUnilateral
        ? [ExerciseSide.LEFT, ExerciseSide.RIGHT]
        : [ExerciseSide.BOTH];

      const sets: ActualSet[] = [];

      for (const roundNumber of rounds) {
        for (const side of sides) {
          const draft: ActualSet = {
            ...createOwnedEntity(userId),

            workoutExerciseId: exercise.id,
            plannedSetId: null,

            setNumber: sets.length + 1,
            roundNumber,
            pairNumber: null,

            setType: block.blockType === 'WARMUP'
              ? SetType.WARMUP
              : SetType.WORKING,

            side,

            intervalPhase: block.blockType === 'INTERVAL'
              ? IntervalPhase.WORK
              : null,

            actualWeightKg: null,
            weightUnitCount: null,
            actualReps: null,
            actualDurationSec: null,
            actualDistanceM: null,
            actualSpeedKmh: null,
            actualInclinePct: null,

            status: ActualSetStatus.PENDING,
            completedAt: null,
          };

          sets.push(
            initializeCardioDistance(draft, {
              exercise: exercise.exerciseSnapshot,
              setup: exercise.setupSnapshot,
              blockType: block.blockType,
              rounds: block.rounds,
            }),
          );
        }
      }

      await db.workoutExercises.add(exercise);
      await db.actualSets.bulkAdd(sets);

      await touchWorkout(userId, workout.id);

      return exercise;
    },
  );
}

export async function replaceWorkoutExercise(
  userId: UUID,
  input: ReplaceWorkoutExerciseInput,
): Promise<WorkoutExercise> {
  return db.transaction(
    'rw',
    getExerciseManagementTables(),
    async () => {
      const context = await getEditableExerciseContext(
        userId,
        input.workoutExerciseId,
      );

      const { exercise, block, workout, actualSets } =
        context;

      assertExerciseIsActive(exercise);
      assertExerciseHasNoCompletedSets(context);

      if (
        exercise.exerciseId === input.replacementExerciseId &&
        exercise.setupId === input.setupId
      ) {
        throw new Error(
          'Выберите другое упражнение или настройку.',
        );
      }

      const snapshots = await loadExerciseSnapshots(
        userId,
        input.replacementExerciseId,
        input.setupId,
      );

      const source = exercise.exerciseSnapshot;
      const target = snapshots.exerciseSnapshot;

      if (
        source.activityType !== target.activityType ||
        source.loadType !== target.loadType ||
        source.isUnilateral !== target.isUnilateral
      ) {
        throw new Error(
          'Выбранное упражнение имеет несовместимый тип нагрузки.',
        );
      }

      const replacement: WorkoutExercise = {
        ...createOwnedEntity(userId),

        workoutBlockId: block.id,
        templateExerciseId: null,

        exerciseId: input.replacementExerciseId,
        setupId: input.setupId,

        ...snapshots,

        plannedSortOrder: null,
        sortOrder: exercise.sortOrder,

        origin: WorkoutExerciseOrigin.REPLACEMENT,
        status: WorkoutExerciseStatus.PENDING,
      };

      const setContext = {
        exercise: replacement.exerciseSnapshot,
        setup: replacement.setupSnapshot,
        blockType: block.blockType,
        rounds: block.rounds,
      };

      const replacementSets = actualSets
        .filter(set => set.status === ActualSetStatus.PENDING)
        .map(set => {
          const visibility = getActualSetFieldVisibility(
            setContext,
            set.intervalPhase,
          );

          const draft: ActualSet = {
            ...createOwnedEntity(userId),

            workoutExerciseId: replacement.id,
            plannedSetId: set.plannedSetId,

            setNumber: set.setNumber,
            roundNumber: set.roundNumber,
            pairNumber: set.pairNumber,

            setType: set.setType,
            side: set.side,
            intervalPhase: set.intervalPhase,

            actualWeightKg: null,
            weightUnitCount: null,

            actualReps: visibility.actualReps
              ? set.actualReps
              : null,

            actualDurationSec: visibility.actualDurationSec
              ? set.actualDurationSec
              : null,

            actualDistanceM: null,
            actualSpeedKmh: null,
            actualInclinePct: null,

            status: ActualSetStatus.PENDING,
            completedAt: null,
          };

          return initializeCardioDistance(
            draft,
            setContext,
          );
        });

      if (replacementSets.length === 0) {
        throw new Error(
          'Нет ожидающих подходов для замены.',
        );
      }

      const timestamp = now();

      const siblings = await db.workoutExercises
        .where('workoutBlockId')
        .equals(block.id)
        .toArray();

      if (siblings.some(item => item.ownerId !== userId)) {
        throw new Error(
          'Нарушена принадлежность упражнений.',
        );
      }

      for (const sibling of siblings) {
        if (sibling.sortOrder >= exercise.sortOrder) {
          await db.workoutExercises.update(sibling.id, {
            sortOrder: sibling.sortOrder + 1,
            updatedAt: timestamp,
            updatedBy: userId,
          });
        }
      }

      for (const set of actualSets) {
        if (set.status === ActualSetStatus.PENDING) {
          await db.actualSets.update(set.id, {
            status: ActualSetStatus.SKIPPED,
            completedAt: null,
            updatedAt: timestamp,
            updatedBy: userId,
          });
        }
      }

      await db.workoutExercises.update(exercise.id, {
        status: WorkoutExerciseStatus.REPLACED,
        updatedAt: timestamp,
        updatedBy: userId,
      });

      await db.workoutExercises.add(replacement);

      await db.actualSets.bulkAdd(replacementSets);

      await db.exerciseReplacements.add({
        ...createOwnedEntity(userId),

        workoutId: workout.id,
        originalExerciseId: exercise.id,
        replacementExerciseId: replacement.id,
      });

      await touchWorkout(userId, workout.id);

      return replacement;
    },
  );
}
