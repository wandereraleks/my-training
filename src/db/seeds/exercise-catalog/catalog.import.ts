import { db } from '../../database';

import {
  equipmentRepository,
} from '../../repositories/equipment.repository';

import {
  exerciseMediaRepository,
} from '../../repositories/exercise-media.repository';

import {
  prepareCatalogImage,
} from './catalog.images';

import type {
  ProcessedImage,
} from '../../../shared/lib/image-processing/types';

import type { UUID } from '../../../entities/base';

import type {
  Exercise,
} from '../../../entities/exercise/model';

import {
  MuscleRole,
} from '../../../entities/exercise/types';

import {
  createOwnedEntity,
  now,
} from '../../../shared/lib/entity';

import {
  exerciseRepository,
} from '../../repositories/exercise.repository';

import {
  exerciseRelationsRepository,
} from '../../repositories/exercise-relations.repository';

import {
  exerciseAlternativeRepository,
} from '../../repositories/exercise-alternative.repository';

import type {
  CatalogExercise,
  ExerciseCatalogBatch,
  ExerciseCatalogEntry,
  ExerciseCatalogImport,
} from './catalog.types';

import {
  normalizeCatalogName,
  validateCatalogBatch,
} from './catalog.validation';

export interface CatalogImportOptions {
  prepareImage?: (
    exercise: CatalogExercise,
  ) => Promise<ProcessedImage | null>;

  allowNewEquipment?: boolean;
}

export interface CatalogImportResult {
  catalogId: string;
  batchId: string;
  alreadyImported: boolean;
  createdExerciseCount: number;
  linkedExerciseCount: number;
  deferredAlternativeCount: number;
}

function resolveDictionaryId(
  items: { id: UUID; name: string }[],
  name: string,
  dictionary: string,
): UUID {
  const matches = items.filter(
    item =>
      normalizeCatalogName(item.name) ===
      normalizeCatalogName(name),
  );

  if (matches.length !== 1) {
    throw new Error(
      `${dictionary}: не удалось однозначно определить "${name}".`,
    );
  }

  return matches[0].id;
}

export function isCatalogExerciseCompatible(
  existing: Exercise,
  item: CatalogExercise,
): boolean {
  return (
    existing.activityType === item.activityType &&
    existing.loadType === item.loadType &&
    existing.weightMode === item.weightMode &&
    existing.isUnilateral === item.isUnilateral
  );
}

export async function importCatalogBatch(
  userId: UUID,
  input: ExerciseCatalogBatch,
  catalogBatches: ExerciseCatalogBatch[] = [input],
  options: CatalogImportOptions = {},
): Promise<CatalogImportResult> {
  const batch = validateCatalogBatch(input);

  const definitions = catalogBatches
    .map(validateCatalogBatch)
    .filter(item => item.catalogId === batch.catalogId)
    .flatMap(item => item.exercises);

  // Не загружаем фотографии повторно
  // для уже импортированного пакета.

  const imported = await db.exerciseCatalogImports
    .where('[ownerId+catalogId+batchId]')
    .equals([
      userId,
      batch.catalogId,
      batch.batchId,
    ])
    .first();

  if (imported) {
    return {
      catalogId: batch.catalogId,
      batchId: batch.batchId,
      alreadyImported: true,
      createdExerciseCount: 0,
      linkedExerciseCount: 0,
      deferredAlternativeCount: 0,
    };
  }

  // Fetch и Canvas выполняются вне транзакции.

  const preparedImages =
    new Map<string, ProcessedImage>();

  for (const item of batch.exercises) {
    const image = await (
      options.prepareImage ?? prepareCatalogImage
    )(item);

    if (image) {
      preparedImages.set(
        item.exerciseKey,
        image,
      );
    }
  }

  return db.transaction(
    'rw',
    [
      db.exercises,
      db.muscleGroups,
      db.equipment,
      db.exerciseMuscles,
      db.exerciseEquipment,
      db.exerciseAlternatives,
      db.exerciseCatalogEntries,
      db.exerciseCatalogImports,
      db.exerciseMedia,
      db.mediaFiles,
    ],
    async () => {
      const previousImport =
        await db.exerciseCatalogImports
          .where('[ownerId+catalogId+batchId]')
          .equals([
            userId,
            batch.catalogId,
            batch.batchId,
          ])
          .first();

      if (previousImport) {
        return {
          catalogId: batch.catalogId,
          batchId: batch.batchId,
          alreadyImported: true,
          createdExerciseCount: 0,
          linkedExerciseCount: 0,
          deferredAlternativeCount: 0,
        };
      }

      const exercises = await db.exercises
        .where('ownerId')
        .equals(userId)
        .toArray();

      const muscles = await db.muscleGroups
        .where('ownerId')
        .equals(userId)
        .toArray();

      const equipment = await db.equipment
        .where('ownerId')
        .equals(userId)
        .toArray();

      const entries =
        await db.exerciseCatalogEntries
          .where('ownerId')
          .equals(userId)
          .filter(
            item => item.catalogId === batch.catalogId,
          )
          .toArray();

      const entriesByKey = new Map(
        entries.map(
          item => [item.exerciseKey, item],
        ),
      );

      const exercisesById = new Map(
        exercises.map(item => [item.id, item]),
      );

      const newKeys = new Set<string>();

      let createdExerciseCount = 0;
      let linkedExerciseCount = 0;
      let deferredAlternativeCount = 0;

      // Первый проход: упражнения и справочники.

      for (const item of batch.exercises) {
        const previous =
          entriesByKey.get(item.exerciseKey);

        if (previous) {
          if (!exercisesById.has(previous.exerciseId)) {
            throw new Error(
              `Нарушена связь каталога: ${item.exerciseKey}.`,
            );
          }

          continue;
        }

        const matches = exercises.filter(
          exercise =>
            normalizeCatalogName(exercise.name) ===
            normalizeCatalogName(item.name),
        );

        if (matches.length > 1) {
          throw new Error(
            `Несколько упражнений с названием "${item.name}".`,
          );
        }

        let exercise = matches[0];

        if (exercise) {
          if (!isCatalogExerciseCompatible(exercise, item)) {
            throw new Error(
              `Несовместимое упражнение "${item.name}".`,
            );
          }

          const existingMapping =
            await db.exerciseCatalogEntries
              .where('exerciseId')
              .equals(exercise.id)
              .filter(
                entry => entry.ownerId === userId,
              )
              .first();

          if (existingMapping) {
            throw new Error(
              `Упражнение "${item.name}" уже связано с другим ключом каталога.`,
            );
          }

          linkedExerciseCount += 1;
        } else {
        const muscleAssignments = [
          ...item.muscles.primary.map(name => ({
            muscleGroupId: resolveDictionaryId(
              muscles,
              name,
              'Мышцы',
            ),
            role: MuscleRole.PRIMARY,
          })),

          ...item.muscles.secondary.map(name => ({
            muscleGroupId: resolveDictionaryId(
              muscles,
              name,
              'Мышцы',
            ),
            role: MuscleRole.SECONDARY,
          })),
        ];


          const equipmentIds: UUID[] = [];

          for (const name of item.equipment) {
            const matches = equipment.filter(
              entry =>
                normalizeCatalogName(entry.name) ===
                normalizeCatalogName(name),
            );

            if (
              matches.length === 0 &&
              options.allowNewEquipment
            ) {
              const created =
                await equipmentRepository.create(
                  userId,
                  { name: name.trim() },
                );

              equipment.push(created);
              equipmentIds.push(created.id);
              continue;
            }

            equipmentIds.push(
              resolveDictionaryId(
                equipment,
                name,
                'Оборудование',
              ),
            );
          }

          exercise = await exerciseRepository.create(
            userId,
            {
              name: item.name,
              activityType: item.activityType,
              loadType: item.loadType,
              weightMode: item.weightMode,

              description: item.description,
              technique: item.technique,
              commonMistakes: item.commonMistakes,
              personalNotes: '',

              isUnilateral: item.isUnilateral,
              defaultRestSec: item.defaultRestSec,
              weightIncrementKg: item.weightIncrementKg,
              progressionEnabled: item.progressionEnabled,
            },
          );

          await exerciseRelationsRepository.setRelations(
            userId,
            exercise.id,
            muscleAssignments,
            equipmentIds,
          );

          const processedImage =
            preparedImages.get(item.exerciseKey);

          if (processedImage) {
            await exerciseMediaRepository.addImage(
              userId,
              {
                exerciseId: exercise.id,
                processedImage,
                caption:
                  item.imageAttribution ?? '',
                isCover: true,
              },
            );
          }

          exercises.push(exercise);
          exercisesById.set(exercise.id, exercise);

          createdExerciseCount += 1;
        }

        const entry: ExerciseCatalogEntry = {
          ...createOwnedEntity(userId),

          catalogId: batch.catalogId,
          batchId: batch.batchId,
          exerciseKey: item.exerciseKey,
          exerciseId: exercise.id,
          alternativeKeys: [...item.alternativeKeys],
        };

        await db.exerciseCatalogEntries.add(entry);

        entriesByKey.set(item.exerciseKey, entry);
        newKeys.add(item.exerciseKey);
      }

      // Второй проход: альтернативы.
      // Обрабатываем только связи с новыми ключами,
      // чтобы не восстанавливать удалённые пользователем
      // связи между ранее импортированными упражнениями.

      const alternativesByKey =
        new Map<string, Set<string>>();

      function registerAlternatives(
        exerciseKey: string,
        alternativeKeys: string[],
      ) {
        const keys = alternativesByKey.get(exerciseKey)
          ?? new Set<string>();

        for (const key of alternativeKeys) {
          keys.add(key);
        }

        alternativesByKey.set(exerciseKey, keys);
      }

      for (const entry of entriesByKey.values()) {
        registerAlternatives(
          entry.exerciseKey,
          entry.alternativeKeys ?? [],
        );
      }

      for (const item of [...definitions, ...batch.exercises]) {
        registerAlternatives(
          item.exerciseKey,
          item.alternativeKeys,
        );
      }

      for (const [exerciseKey, alternativeKeys] of alternativesByKey) {
        const source =
          entriesByKey.get(exerciseKey);

        if (!source) continue;

        for (const alternativeKey of alternativeKeys) {
          if (
            !newKeys.has(exerciseKey) &&
            !newKeys.has(alternativeKey)
          ) {
            continue;
          }

          const target =
            entriesByKey.get(alternativeKey);

          if (!target) {
            deferredAlternativeCount += 1;
            continue;
          }

          if (source.exerciseId === target.exerciseId) {
            continue;
          }

          const sourceExercise =
            exercisesById.get(source.exerciseId);

          const targetExercise =
            exercisesById.get(target.exerciseId);

          if (!sourceExercise || !targetExercise) {
            throw new Error(
              'Нарушена связь альтернативы каталога.',
            );
          }

          if (
            sourceExercise.isArchived ||
            targetExercise.isArchived
          ) {
            continue;
          }

          if (
            sourceExercise.activityType !==
              targetExercise.activityType ||
            sourceExercise.loadType !==
              targetExercise.loadType ||
            sourceExercise.isUnilateral !==
              targetExercise.isUnilateral
          ) {
            throw new Error(
              `Несовместимые альтернативы: ${exerciseKey} и ${alternativeKey}.`,
            );
          }

          const existing =
            await db.exerciseAlternatives
              .where('[exerciseId+alternativeId]')
              .equals([
                source.exerciseId,
                target.exerciseId,
              ])
              .first();

          if (existing) {
            if (existing.ownerId !== userId) {
              throw new Error(
                'Связь альтернативы недоступна.',
              );
            }

            continue;
          }

          await exerciseAlternativeRepository.create(
            userId,
            {
              exerciseId: source.exerciseId,
              alternativeId: target.exerciseId,
              createReverse: true,
            },
          );
        }
      }

      // Регистрируем только успешно завершённый импорт.

      const record: ExerciseCatalogImport = {
        ...createOwnedEntity(userId),

        catalogId: batch.catalogId,
        batchId: batch.batchId,
        schemaVersion: batch.schemaVersion,
        importedAt: now(),

        createdExerciseCount,
        linkedExerciseCount,
      };

      await db.exerciseCatalogImports.add(record);

      return {
        catalogId: batch.catalogId,
        batchId: batch.batchId,
        alreadyImported: false,
        createdExerciseCount,
        linkedExerciseCount,
        deferredAlternativeCount,
      };
    },
  );
}
