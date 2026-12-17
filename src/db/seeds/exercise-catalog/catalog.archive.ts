import { unzip } from 'fflate';

import type { UUID } from '../../../entities/base';

import type {
  CatalogExercise,
  ExerciseCatalogBatch,
} from './catalog.types';

import {
  validateCatalogBatch,
} from './catalog.validation';

import {
  importCatalogBatch,
} from './catalog.import';

import {
  imageProcessingService,
} from '../../../shared/lib/image-processing/image-processing.service';

const MB = 1024 * 1024;

const MAX_ARCHIVE_SIZE = 64 * MB;
const MAX_UNCOMPRESSED_SIZE = 80 * MB;
const MAX_MANIFEST_SIZE = 1 * MB;
const MAX_IMAGE_SIZE = 8 * MB;
const MAX_EXERCISES = 100;

export interface CatalogArchive {
  batch: ExerciseCatalogBatch;
  images: ReadonlyMap<string, Blob>;
}

function getImageMimeType(
  name: string,
  bytes: Uint8Array,
): string {
  if (
    /\.(jpg|jpeg)$/.test(name) &&
    bytes[0] === 255 &&
    bytes[1] === 216 &&
    bytes[2] === 255
  ) {
    return 'image/jpeg';
  }

  if (
    name.endsWith('.png') &&
    [137, 80, 78, 71, 13, 10, 26, 10]
      .every((value, index) =>
        bytes[index] === value
      )
  ) {
    return 'image/png';
  }

  if (
    name.endsWith('.webp') &&
    String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
    String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
  ) {
    return 'image/webp';
  }

  throw new Error(
    `Некорректный формат фотографии: ${name}.`,
  );
}

function unpackArchive(
  bytes: Uint8Array,
): Promise<Record<string, Uint8Array>> {
  return new Promise((resolve, reject) => {
    const paths = new Set<string>();
    const sizes = new Map<string, number>();

    let totalSize = 0;
    let validationError: Error | null = null;

    unzip(
      bytes,
      {
        filter: file => {
          if (validationError) return false;

          if (file.name === 'images/' &&
              file.originalSize === 0) {
            return false;
          }

          const isManifest =
            file.name === 'catalog.json';

          const isImage =
            /^images\/[a-z0-9-]+\.(jpg|jpeg|png|webp)$/
              .test(file.name);

          if (!isManifest && !isImage) {
            validationError = new Error(
              `Недопустимый файл: ${file.name}.`,
            );
            return false;
          }

          if (paths.has(file.name)) {
            validationError = new Error(
              `Повторяющийся файл: ${file.name}.`,
            );
            return false;
          }

          const limit = isManifest
            ? MAX_MANIFEST_SIZE
            : MAX_IMAGE_SIZE;

          if (
            !Number.isSafeInteger(file.originalSize) ||
            file.originalSize <= 0 ||
            file.originalSize > limit
          ) {
            validationError = new Error(
              `Недопустимый размер файла: ${file.name}.`,
            );
            return false;
          }

          totalSize += file.originalSize;

          if (
            totalSize > MAX_UNCOMPRESSED_SIZE ||
            paths.size >= MAX_EXERCISES + 1
          ) {
            validationError = new Error(
              'Превышен допустимый размер каталога.',
            );
            return false;
          }

          paths.add(file.name);
          sizes.set(file.name, file.originalSize);

          return true;
        },
      },
      (error, files) => {
        if (validationError) {
          reject(validationError);
          return;
        }

        if (error) {
          reject(new Error(
            'Не удалось прочитать ZIP-архив.',
          ));
          return;
        }

        for (const [name, content] of Object.entries(files)) {
          if (content.byteLength !== sizes.get(name)) {
            reject(new Error(
              `Повреждённый файл: ${name}.`,
            ));
            return;
          }
        }

        resolve(files);
      },
    );
  });
}

export async function readCatalogArchive(
  file: Blob,
): Promise<CatalogArchive> {
  if (
    file.size === 0 ||
    file.size > MAX_ARCHIVE_SIZE
  ) {
    throw new Error(
      'Размер ZIP-файла должен быть от 1 байта до 64 МБ.',
    );
  }

  const bytes = new Uint8Array(
    await file.arrayBuffer(),
  );

  const contents = await unpackArchive(bytes);

  const manifest = contents['catalog.json'];

  if (!manifest) {
    throw new Error(
      'В архиве отсутствует catalog.json.',
    );
  }

  let raw: unknown;

  try {
    raw = JSON.parse(
      new TextDecoder('utf-8', {
        fatal: true,
      }).decode(manifest),
    );
  } catch {
    throw new Error(
      'Некорректный файл catalog.json.',
    );
  }

  const batch = validateCatalogBatch(raw);

  if (batch.exercises.length > MAX_EXERCISES) {
    throw new Error(
      'В одном пакете допускается до 100 упражнений.',
    );
  }

  const images = new Map<string, Blob>();

  const expectedPaths = new Set([
    'catalog.json',
  ]);

  for (const exercise of batch.exercises) {
    if (!exercise.image) continue;

    const path = `images/${exercise.image}`;

    const content = contents[path];

    if (!content) {
      throw new Error(
        `Фотография не найдена: ${exercise.image}.`,
      );
    }

    expectedPaths.add(path);

    const mimeType = getImageMimeType(
      exercise.image,
      content,
    );

    images.set(
      exercise.image,
      new Blob(
        [new Uint8Array(content).buffer],
        { type: mimeType },
      ),
    );
  }

  for (const path of Object.keys(contents)) {
    if (!expectedPaths.has(path)) {
      throw new Error(
        `Лишний файл в архиве: ${path}.`,
      );
    }
  }

  return { batch, images };
}

async function prepareArchiveImage(
  archive: CatalogArchive,
  exercise: CatalogExercise,
) {
  if (!exercise.image) {
    return null;
  }

  const image = archive.images.get(exercise.image);

  if (!image) {
    throw new Error(
      `Фотография не найдена: ${exercise.image}.`,
    );
  }

  return imageProcessingService.process(
    new File(
      [image],
      exercise.image,
      { type: image.type },
    ),
  );
}

export async function importCatalogArchive(
  userId: UUID,
  archive: CatalogArchive,
) {
  return importCatalogBatch(
    userId,
    archive.batch,
    [archive.batch],
    {
      allowNewEquipment: true,

      prepareImage: exercise =>
        prepareArchiveImage(archive, exercise),
    },
  );
}
