import { db } from '../../database';

import type { UUID } from '../../../entities/base';

import type {
  ExerciseCatalogBatch,
} from './catalog.types';

import {
  isCatalogExerciseCompatible,
} from './catalog.import';

import {
  normalizeCatalogName,
  validateCatalogBatch,
} from './catalog.validation';

export type CatalogPreviewStatus =
  | 'NEW'
  | 'LINK'
  | 'EXISTS'
  | 'CONFLICT';

export interface CatalogPreviewItem {
  exerciseKey: string;
  name: string;
  status: CatalogPreviewStatus;
  conflict?: string;
}

export interface CatalogPreview {
  catalogId: string;
  batchId: string;

  alreadyImported: boolean;

  totalCount: number;
  newCount: number;
  linkedCount: number;
  existingCount: number;
  conflictCount: number;

  imageCount: number;
  newImageCount: number;

  newEquipment: string[];
  errors: string[];

  items: CatalogPreviewItem[];
}

export async function previewCatalogBatch(
  userId: UUID,
  input: ExerciseCatalogBatch,
): Promise<CatalogPreview> {
  const batch = validateCatalogBatch(input);

  return db.transaction(
    'r',
    [
      db.exercises,
      db.exerciseCatalogEntries,
      db.exerciseCatalogImports,
      db.muscleGroups,
      db.equipment,
    ],
    async () => {
      const imported =
        await db.exerciseCatalogImports
          .where('[ownerId+catalogId+batchId]')
          .equals([
            userId,
            batch.catalogId,
            batch.batchId,
          ])
          .first();

      const result: CatalogPreview = {
        catalogId: batch.catalogId,
        batchId: batch.batchId,

        alreadyImported: Boolean(imported),

        totalCount: batch.exercises.length,
        newCount: 0,
        linkedCount: 0,
        existingCount: 0,
        conflictCount: 0,

        imageCount: batch.exercises.filter(
          item => item.image !== null,
        ).length,

        newImageCount: 0,

        newEquipment: [],
        errors: [],
        items: [],
      };

      if (imported) {
        result.existingCount = batch.exercises.length;

        result.items = batch.exercises.map(item => ({
          exerciseKey: item.exerciseKey,
          name: item.name,
          status: 'EXISTS',
        }));

        return result;
      }

      const [
        exercises,
        entries,
        muscles,
        equipment,
      ] = await Promise.all([
        db.exercises
          .where('ownerId')
          .equals(userId)
          .toArray(),

        db.exerciseCatalogEntries
          .where('ownerId')
          .equals(userId)
          .toArray(),

        db.muscleGroups
          .where('ownerId')
          .equals(userId)
          .toArray(),

        db.equipment
          .where('ownerId')
          .equals(userId)
          .toArray(),
      ]);

      const exercisesById = new Map(
        exercises.map(item => [item.id, item]),
      );

      const entriesByKey = new Map(
        entries
          .filter(item =>
            item.catalogId === batch.catalogId,
          )
          .map(item =>
            [item.exerciseKey, item],
          ),
      );

      const newEquipment = new Map<string, string>();

      function addConflict(
        exercise: CatalogPreviewItem,
        message: string,
      ) {
        result.conflictCount += 1;

        result.items.push({
          ...exercise,
          status: 'CONFLICT',
          conflict: message,
        });
      }

      for (const item of batch.exercises) {
        const previewItem: CatalogPreviewItem = {
          exerciseKey: item.exerciseKey,
          name: item.name,
          status: 'NEW',
        };

        const previous =
          entriesByKey.get(item.exerciseKey);

        if (previous) {
          if (!exercisesById.has(previous.exerciseId)) {
            addConflict(
              previewItem,
              'Нарушена связь с существующим упражнением.',
            );

            continue;
          }

          result.existingCount += 1;

          result.items.push({
            ...previewItem,
            status: 'EXISTS',
          });

          continue;
        }

        const matches = exercises.filter(exercise =>
          normalizeCatalogName(exercise.name) ===
          normalizeCatalogName(item.name),
        );

        if (matches.length > 1) {
          addConflict(
            previewItem,
            'Найдено несколько упражнений с таким названием.',
          );

          continue;
        }

        const existing = matches[0];

        if (existing) {
          if (
            !isCatalogExerciseCompatible(existing, item)
          ) {
            addConflict(
              previewItem,
              'Не совпадает тип нагрузки или способ учёта веса.',
            );

            continue;
          }

          if (entries.some(entry =>
            entry.exerciseId === existing.id,
          )) {
            addConflict(
              previewItem,
              'Упражнение связано с другим ключом каталога.',
            );

            continue;
          }

          result.linkedCount += 1;

          result.items.push({
            ...previewItem,
            status: 'LINK',
          });

          continue;
        }

        const missingMuscles = [
          ...item.muscles.primary,
          ...item.muscles.secondary,
        ].filter(name =>
          muscles.filter(group =>
            normalizeCatalogName(group.name) ===
            normalizeCatalogName(name),
          ).length !== 1,
        );

        if (missingMuscles.length > 0) {
          addConflict(
            previewItem,
            `Не определены группы мышц: ${
              missingMuscles.join(', ')
            }.`,
          );

          continue;
        }

        const ambiguousEquipment =
          item.equipment.filter(name =>
            equipment.filter(entry =>
              normalizeCatalogName(entry.name) ===
              normalizeCatalogName(name),
            ).length > 1,
          );

        if (ambiguousEquipment.length > 0) {
          addConflict(
            previewItem,
            `Неоднозначное оборудование: ${
              ambiguousEquipment.join(', ')
            }.`,
          );

          continue;
        }

        for (const name of item.equipment) {
          const key = normalizeCatalogName(name);

          if (!equipment.some(entry =>
            normalizeCatalogName(entry.name) === key,
          )) {
            newEquipment.set(key, name.trim());
          }
        }

        result.newCount += 1;

        if (item.image) {
          result.newImageCount += 1;
        }

        result.items.push(previewItem);
      }

      result.newEquipment =
        [...newEquipment.values()];

      if (result.conflictCount > 0) {
        result.errors.push(
          'Устраните конфликты перед импортом.',
        );
      }

      return result;
    },
  );
}
