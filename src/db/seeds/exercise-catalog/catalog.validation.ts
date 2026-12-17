import {
  ActivityType,
  LoadType,
  WeightMode,
} from '../../../entities/exercise/types';

import type {
  ExerciseCatalogBatch,
} from './catalog.types';

function assert(
  condition: unknown,
  message: string,
): asserts condition {
  if (!condition) {
    throw new Error(
      `Каталог упражнений: ${message}`,
    );
  }
}

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isKey(
  value: unknown,
): value is string {
  return (
    typeof value === 'string' &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
  );
}

function isText(
  value: unknown,
): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length > 0
  );
}

function isStringArray(
  value: unknown,
): value is string[] {
  return (
    Array.isArray(value) &&
    value.every(isText) &&
    new Set(value).size === value.length
  );
}

export function normalizeCatalogName(
  value: string,
): string {
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('ru')
    .replace(/ё/g, 'е');
}

export function validateCatalogBatch(
  value: unknown,
): ExerciseCatalogBatch {
  assert(isRecord(value), 'Некорректный пакет.');

  assert(
    value.format === 'my-training-exercise-catalog',
    'Неизвестный формат.',
  );

  assert(
    value.schemaVersion === 1,
    'Неподдерживаемая версия схемы.',
  );

  assert(isKey(value.catalogId), 'Некорректный catalogId.');
  assert(isKey(value.batchId), 'Некорректный batchId.');

  assert(
    Array.isArray(value.exercises) &&
    value.exercises.length > 0,
    'Пакет не содержит упражнений.',
  );

  const keys = new Set<string>();
  const names = new Set<string>();

  for (const item of value.exercises) {
    assert(isRecord(item), 'Некорректное упражнение.');

    assert(
      isKey(item.exerciseKey),
      'Некорректный exerciseKey.',
    );

    const prefix = item.exerciseKey;

    assert(
      !keys.has(prefix),
      `${prefix}: повторяющийся ключ.`,
    );

    keys.add(prefix);

    assert(isText(item.name), `${prefix}: нет названия.`);

    const normalizedName =
      normalizeCatalogName(item.name);

    assert(
      !names.has(normalizedName),
      `${prefix}: повторяющееся название.`,
    );

    names.add(normalizedName);

    assert(
      Object.values(ActivityType).some(
        type => type === item.activityType,
      ),
      `${prefix}: неизвестный тип активности.`,
    );

    assert(
      Object.values(LoadType).some(
        type => type === item.loadType,
      ),
      `${prefix}: неизвестный тип нагрузки.`,
    );

    assert(
      item.weightMode === null ||
      Object.values(WeightMode).some(
        mode => mode === item.weightMode,
      ),
      `${prefix}: неизвестный способ учёта веса.`,
    );

    const requiresWeight =
      item.loadType === LoadType.EXTERNAL_WEIGHT ||
      item.loadType === LoadType.ASSISTED;

    assert(
      requiresWeight
        ? item.weightMode !== null
        : item.weightMode === null,
      `${prefix}: несовместимый способ учёта веса.`,
    );

    for (const field of [
      'description',
      'technique',
      'commonMistakes',
    ]) {
      assert(
        typeof item[field] === 'string',
        `${prefix}: некорректное поле ${field}.`,
      );
    }

    assert(
      typeof item.isUnilateral === 'boolean',
      `${prefix}: некорректный isUnilateral.`,
    );

    assert(
      typeof item.progressionEnabled === 'boolean',
      `${prefix}: некорректный progressionEnabled.`,
    );

    assert(
      typeof item.defaultRestSec === 'number' &&
      Number.isInteger(item.defaultRestSec) &&
      item.defaultRestSec >= 0,
      `${prefix}: некорректное время отдыха.`,
    );

    assert(
      item.weightIncrementKg === null ||
      (
        typeof item.weightIncrementKg === 'number' &&
        Number.isFinite(item.weightIncrementKg) &&
        item.weightIncrementKg > 0
      ),
      `${prefix}: некорректный шаг веса.`,
    );

    assert(
      requiresWeight ||
      item.weightIncrementKg === null,
      `${prefix}: шаг веса неприменим.`,
    );

    assert(
      isRecord(item.muscles),
      `${prefix}: отсутствуют группы мышц.`,
    );

    assert(
      isStringArray(item.muscles.primary),
      `${prefix}: некорректные основные мышцы.`,
    );

    assert(
      isStringArray(item.muscles.secondary),
      `${prefix}: некорректные вспомогательные мышцы.`,
    );

    const muscleNames = [
      ...item.muscles.primary,
      ...item.muscles.secondary,
    ].map(normalizeCatalogName);

    assert(
      new Set(muscleNames).size === muscleNames.length,
      `${prefix}: повторяющиеся группы мышц.`,
    );

    assert(
      isStringArray(item.equipment),
      `${prefix}: некорректное оборудование.`,
    );

    assert(
      new Set(
        item.equipment.map(normalizeCatalogName),
      ).size === item.equipment.length,
      `${prefix}: повторяющееся оборудование.`,
    );

    assert(
      isStringArray(item.alternativeKeys) &&
      item.alternativeKeys.every(isKey),
      `${prefix}: некорректные альтернативы.`,
    );

    assert(
      !item.alternativeKeys.includes(prefix),
      `${prefix}: ссылка упражнения на себя.`,
    );

    assert(
      item.image === null ||
      (
        typeof item.image === 'string' &&
        /^[a-z0-9-]+\.(jpg|jpeg|png|webp)$/.test(
          item.image,
        )
      ),
      `${prefix}: некорректное имя фотографии.`,
    );

    assert(
      item.imageAttribution === undefined ||
      typeof item.imageAttribution === 'string',
      `${prefix}: некорректное авторство фотографии.`,
    );
  }

  return value as unknown as ExerciseCatalogBatch;
}
