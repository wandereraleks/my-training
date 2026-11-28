
import { db } from '../database';

import type { UUID } from '../../entities/base';

import {
  createOwnedEntity,
  createId,
} from '../../shared/lib/entity';

import {
  ExerciseSide,
} from '../../entities/workout-template/types';

import {
  LoadType,
  WeightMode,
} from '../../entities/exercise/types';

import type {
  WorkoutTemplate,
  TemplateVersion,
  TemplateBlock,
  TemplateExercise,
  TemplateSet,
} from '../../entities/workout-template/model';

import type {
  CreateWorkoutTemplateInput,
  WorkoutTemplateInput,
  TemplateSetInput,
} from '../../entities/workout-template/inputs';

import type {
  WorkoutTemplateDetails,
  TemplateBlockDetails,
  TemplateExerciseDetails,
} from '../../entities/workout-template/read-models';

import type {
  ExerciseSnapshot,
  SetupSnapshot,
} from '../../entities/workout-template/snapshots';

import {
  validateCreateTemplate,
} from '../../entities/workout-template/validation';

import {
  createExerciseSnapshot,
  createSetupSnapshot,
} from '../../entities/workout-template/snapshot.factory';

export function getTemplateWriteTables() {
  return [
    db.userProfiles,
    db.exercises,
    db.exerciseSetups,
    db.equipment,
    db.workoutTemplates,
    db.templateVersions,
    db.templateBlocks,
    db.templateExercises,
    db.templateSets,
  ];
}

function validateSetCompatibility(
  snapshot: ExerciseSnapshot,
  set: TemplateSetInput,
): void {
  if (
    snapshot.isUnilateral &&
    set.side === ExerciseSide.BOTH
  ) {
    throw new Error(
      'Для одностороннего упражнения необходимо указать сторону',
    );
  }

  if (
    !snapshot.isUnilateral &&
    (
      set.side !== ExerciseSide.BOTH ||
      set.pairNumber !== null
    )
  ) {
    throw new Error(
      'Сторона или номер пары не применимы к упражнению',
    );
  }

  const supportsWeight =
    snapshot.loadType === LoadType.EXTERNAL_WEIGHT ||
    snapshot.loadType === LoadType.ASSISTED;

  if (!supportsWeight && set.plannedWeightKg !== null) {
    throw new Error(
      'Вес не применим к данному типу нагрузки',
    );
  }

  if (
    set.weightUnitCount !== null &&
    (
      !supportsWeight ||
      snapshot.weightMode !== WeightMode.PER_HAND
    )
  ) {
    throw new Error(
      'Количество единиц веса не применимо',
    );
  }
}

export async function buildTemplateVersion(
  userId: UUID,
  template: WorkoutTemplate,
  version: TemplateVersion,
  input: WorkoutTemplateInput,
  previous?: WorkoutTemplateDetails,
): Promise<WorkoutTemplateDetails> {
  const previousExercises = new Map<
    UUID,
    TemplateExercise
  >();

  for (const block of previous?.blocks ?? []) {
    for (const item of block.exercises) {
      previousExercises.set(
        item.exercise.id,
        item.exercise,
      );
    }
  }

  const blockDetails: TemplateBlockDetails[] = [];

  for (const [blockIndex, blockInput] of input.blocks.entries()) {
    const block: TemplateBlock = {
      ...createOwnedEntity(userId),
      templateVersionId: version.id,
      name: blockInput.name.trim(),
      blockType: blockInput.blockType,
      sortOrder: blockIndex + 1,
      rounds: blockInput.rounds,
      restBetweenExercisesSec:
        blockInput.restBetweenExercisesSec,
      restBetweenRoundsSec:
        blockInput.restBetweenRoundsSec,
      restAfterBlockSec:
        blockInput.restAfterBlockSec,
    };

    const exerciseDetails: TemplateExerciseDetails[] = [];

    for (const [exerciseIndex, exerciseInput] of
      blockInput.exercises.entries()) {

      const sourceId =
        exerciseInput.sourceTemplateExerciseId;

      const previousExercise =
        sourceId !== undefined
          ? previousExercises.get(sourceId)
          : undefined;

      if (sourceId !== undefined && !previousExercise) {
        throw new Error(
          'Упражнение не принадлежит исходной версии',
        );
      }

      const sameExercise =
        previousExercise?.exerciseId ===
        exerciseInput.exerciseId;

      const preserveExerciseSnapshot =
        sameExercise &&
        !exerciseInput.refreshExerciseSnapshot;

      let exerciseSnapshot: ExerciseSnapshot;

      if (preserveExerciseSnapshot && previousExercise) {
        exerciseSnapshot = {
          ...previousExercise.exerciseSnapshot,
        };
      } else {
        const sourceExercise = await db.exercises.get(
          exerciseInput.exerciseId,
        );

        if (
          !sourceExercise ||
          sourceExercise.ownerId !== userId ||
          sourceExercise.isArchived
        ) {
          throw new Error(
            'Упражнение не найдено или недоступно',
          );
        }

        exerciseSnapshot =
          createExerciseSnapshot(sourceExercise);
      }

      let setupSnapshot: SetupSnapshot | null = null;

      const preserveSetupSnapshot =
        sameExercise &&
        previousExercise?.setupId === exerciseInput.setupId &&
        !exerciseInput.refreshSetupSnapshot;

      if (exerciseInput.setupId !== null) {
        if (preserveSetupSnapshot && previousExercise) {
          if (!previousExercise.setupSnapshot) {
            throw new Error(
              'Отсутствует снимок настройки оборудования',
            );
          }

          setupSnapshot = {
            ...previousExercise.setupSnapshot,
            parameters:
              previousExercise.setupSnapshot.parameters.map(
                parameter => ({ ...parameter }),
              ),
          };
        } else {
          const setup = await db.exerciseSetups.get(
            exerciseInput.setupId,
          );

          if (
            !setup ||
            setup.ownerId !== userId ||
            setup.exerciseId !== exerciseInput.exerciseId ||
            setup.isArchived
          ) {
            throw new Error(
              'Настройка оборудования недоступна',
            );
          }

          const equipment = setup.equipmentId
            ? await db.equipment.get(setup.equipmentId)
            : null;

          if (
            setup.equipmentId &&
            (!equipment || equipment.ownerId !== userId)
          ) {
            throw new Error(
              'Оборудование настройки недоступно',
            );
          }

          setupSnapshot = createSetupSnapshot(
            setup,
            equipment ?? null,
          );
        }
      }

      const exercise: TemplateExercise = {
        ...createOwnedEntity(userId),
        logicalId:
          sameExercise && previousExercise
            ? previousExercise.logicalId
            : createId(),
        blockId: block.id,
        exerciseId: exerciseInput.exerciseId,
        setupId: exerciseInput.setupId,
        exerciseSnapshot,
        setupSnapshot,
        sortOrder: exerciseIndex + 1,
        restOverrideSec:
          exerciseInput.restOverrideSec,
        notes: exerciseInput.notes.trim(),
      };

      const sets: TemplateSet[] = [];

      for (const [setIndex, setInput] of
        exerciseInput.sets.entries()) {

        validateSetCompatibility(
          exerciseSnapshot,
          setInput,
        );

        sets.push({
          ...createOwnedEntity(userId),
          templateExerciseId: exercise.id,
          setNumber: setIndex + 1,
          roundNumber: setInput.roundNumber,
          pairNumber: setInput.pairNumber,
          setType: setInput.setType,
          side: setInput.side,
          intervalPhase: setInput.intervalPhase,
          plannedWeightKg: setInput.plannedWeightKg,
          weightUnitCount: setInput.weightUnitCount,
          repsMin: setInput.repsMin,
          repsMax: setInput.repsMax,
          durationSec: setInput.durationSec,
          distanceM: setInput.distanceM,
          speedKmh: setInput.speedKmh,
          inclinePct: setInput.inclinePct,
          restOverrideSec: setInput.restOverrideSec,
        });
      }

      exerciseDetails.push({
        exercise,
        sets,
      });
    }

    blockDetails.push({
      block,
      exercises: exerciseDetails,
    });
  }

  return {
    template,
    version,
    blocks: blockDetails,
  };
}

export async function persistTemplateVersion(
  details: WorkoutTemplateDetails,
): Promise<void> {
  const blocks = details.blocks.map(
    item => item.block,
  );

  const exercises = details.blocks.flatMap(
    item => item.exercises.map(
      exercise => exercise.exercise,
    ),
  );

  const sets = details.blocks.flatMap(
    item => item.exercises.flatMap(
      exercise => exercise.sets,
    ),
  );

  await db.templateVersions.add(details.version);

  if (blocks.length > 0) {
    await db.templateBlocks.bulkAdd(blocks);
  }

  if (exercises.length > 0) {
    await db.templateExercises.bulkAdd(exercises);
  }

  if (sets.length > 0) {
    await db.templateSets.bulkAdd(sets);
  }
}

export async function createWorkoutTemplate(
  userId: UUID,
  input: CreateWorkoutTemplateInput,
): Promise<WorkoutTemplateDetails> {
  validateCreateTemplate(input);

  return db.transaction(
    'rw',
    getTemplateWriteTables(),
    async () => {
      const user = await db.userProfiles.get(userId);

      if (!user) {
        throw new Error('Пользователь не найден');
      }

      const templateBase = createOwnedEntity(userId);
      const versionBase = createOwnedEntity(userId);

      const template: WorkoutTemplate = {
        ...templateBase,
        currentVersionId: versionBase.id,
        isArchived: false,
      };

      const version: TemplateVersion = {
        ...versionBase,
        templateId: template.id,
        versionNumber: 1,
        name: input.name.trim(),
        workoutType: input.workoutType,
        description: input.description.trim(),
        changeReason:
          input.changeReason?.trim() ||
          'Создание шаблона',
      };

      const details = await buildTemplateVersion(
        userId,
        template,
        version,
        input,
      );

      await db.workoutTemplates.add(template);
      await persistTemplateVersion(details);

      return details;
    },
  );
}
