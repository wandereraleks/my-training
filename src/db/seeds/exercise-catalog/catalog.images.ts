import {
  imageProcessingService,
} from '../../../shared/lib/image-processing/image-processing.service';

import type {
  ProcessedImage,
} from '../../../shared/lib/image-processing/types';

import type {
  CatalogExercise,
} from './catalog.types';

const imageModules = import.meta.glob<string>(
  './images/*.{jpg,jpeg,png,webp}',
  {
    eager: true,
    query: '?url',
    import: 'default',
  },
);

export async function prepareCatalogImage(
  exercise: CatalogExercise,
): Promise<ProcessedImage | null> {
  if (!exercise.image) {
    return null;
  }

  const path = `./images/${exercise.image}`;
  const url = imageModules[path];

  if (!url) {
    throw new Error(
      `Фотография каталога не найдена: ${exercise.image}`,
    );
  }

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(
      `Не удалось загрузить фотографию: ${exercise.image}`,
    );
  }

  const blob = await response.blob();

  const file = new File(
    [blob],
    exercise.image,
    {
      type: blob.type,
    },
  );

  return imageProcessingService.process(file);
}
