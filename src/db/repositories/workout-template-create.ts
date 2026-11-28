
import { db } from '../database';

import type { UUID } from '../../entities/base';

import {
  createOwnedEntity,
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
} from '../../entities/workout-template/inputs';

import type {
  WorkoutTemplateDetails,
  TemplateBlockDetails,
  TemplateExerciseDetails,
} from '../../entities/workout-template/read-models';

import type {
  SetupSnapshot,
} from '../../entities/workout-template/snapshots';

import {
  validateCreateTemplate,
} from '../../entities/workout-template/validation';

import {
  createExerciseSnapshot,
  createSetupSnapshot,
} from '../../entities/workout-template/snapshot.factory';

export async function createWorkoutTemplate(
  userId: UUID,
  input: CreateWorkoutTemplateInput,
): Promise<WorkoutTemplateDetails> {
  validateCreateTemplate(input);

  return db.transaction(
    'rw',
    [
      db.userProfiles,
      db.exercises,
      db.exerciseSetups,
      db.equipment,
      db.workoutTemplates,
      db.templateVersions,
      db.templateBlocks,
      db.templateExercises,
      db.templateSets,
    ],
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
          input.changeReason?.trim() || 'Создание шаблона',
      };

      const blocks: TemplateBlock[] = [];
      const exercises: TemplateExercise[] = [];
      const sets: TemplateSet[] = [];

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

        blocks.push(block);

        const exerciseDetails: TemplateExerciseDetails[] = [];

        for (const [exerciseIndex, exerciseInput] of
          blockInput.exercises.entries()) {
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

          let setupSnapshot: SetupSnapshot | null = null;

          if (exerciseInput.setupId !== null) {
            const setup = await db.exerciseSetups.get(
              exerciseInput.setupId,
            );

            if (
              !setup ||
              setup.ownerId !== userId ||
              setup.exerciseId !== sourceExercise.id ||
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

          const exercise: TemplateExercise = {
            ...createOwnedEntity(userId),
            blockId: block.id,
            exerciseId: sourceExercise.id,
            setupId: exerciseInput.setupId,
            exerciseSnapshot:
              createExerciseSnapshot(sourceExercise),
            setupSnapshot,
            sortOrder: exerciseIndex + 1,
            restOverrideSec:
              exerciseInput.restOverrideSec,
            notes: exerciseInput.notes.trim(),
          };

          exercises.push(exercise);

          const exerciseSets: TemplateSet[] = [];

          for (const [setIndex, setInput] of
            exerciseInput.sets.entries()) {
            if (
              sourceExercise.isUnilateral &&
              setInput.side === ExerciseSide.BOTH
            ) {
              throw new Error(
                'Для одностороннего упражнения необходимо указать сторону',
              );
            }

            if (
              !sourceExercise.isUnilateral &&
              (
                setInput.side !== ExerciseSide.BOTH ||
                setInput.pairNumber !== null
              )
            ) {
              throw new Error(
                'Сторона или номер пары не применимы к упражнению',
              );
            }

            const supportsWeight =
              sourceExercise.loadType === LoadType.EXTERNAL_WEIGHT ||
              sourceExercise.loadType === LoadType.ASSISTED;

            if (
              !supportsWeight &&
              setInput.plannedWeightKg !== null
            ) {
              throw new Error(
                'Вес не применим к данному типу нагрузки',
              );
            }

            if (
              setInput.weightUnitCount !== null &&
              (
                !supportsWeight ||
                sourceExercise.weightMode !== WeightMode.PER_HAND
              )
            ) {
              throw new Error(
                'Количество единиц веса не применимо',
              );
            }

            const set: TemplateSet = {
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
            };

            sets.push(set);
            exerciseSets.push(set);
          }

          exerciseDetails.push({
            exercise,
            sets: exerciseSets,
          });
        }

        blockDetails.push({
          block,
          exercises: exerciseDetails,
        });
      }

      await db.workoutTemplates.add(template);
      await db.templateVersions.add(version);

      if (blocks.length > 0) {
        await db.templateBlocks.bulkAdd(blocks);
      }

      if (exercises.length > 0) {
        await db.templateExercises.bulkAdd(exercises);
      }

      if (sets.length > 0) {
        await db.templateSets.bulkAdd(sets);
      }

      return {
        template,
        version,
        blocks: blockDetails,
      };
    },
  );
}
