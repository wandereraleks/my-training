import type {
  UUID,
} from '../../../entities/base';

import {
  getCatalogBatches,
} from './catalog.registry';

import {
  importCatalogBatch,
  type CatalogImportResult,
} from './catalog.import';

export async function seedExerciseCatalog(
  userId: UUID,
): Promise<CatalogImportResult[]> {
  const batches = getCatalogBatches();

  const results: CatalogImportResult[] = [];

  for (const batch of batches) {
    const result = await importCatalogBatch(
      userId,
      batch,
      batches,
    );

    results.push(result);
  }

  return results;
}
