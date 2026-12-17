import type {
  ExerciseCatalogBatch,
} from './catalog.types';

import {
  validateCatalogBatch,
} from './catalog.validation';

const modules = import.meta.glob<unknown>(
  './batches/*.json',
  {
    eager: true,
    import: 'default',
  },
);

export function getCatalogBatches():
  ExerciseCatalogBatch[] {
  const batches = Object.entries(modules)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, value]) =>
      validateCatalogBatch(value),
    );

  const batchKeys = new Set<string>();
  const exerciseKeys = new Set<string>();

  for (const batch of batches) {
    const batchKey =
      `${batch.catalogId}:${batch.batchId}`;

    if (batchKeys.has(batchKey)) {
      throw new Error(
        `Повторяющийся пакет: ${batchKey}`,
      );
    }

    batchKeys.add(batchKey);

    for (const exercise of batch.exercises) {
      const exerciseKey =
        `${batch.catalogId}:${exercise.exerciseKey}`;

      if (exerciseKeys.has(exerciseKey)) {
        throw new Error(
          `Повторяющийся ключ: ${exerciseKey}`,
        );
      }

      exerciseKeys.add(exerciseKey);
    }
  }

  return batches;
}
