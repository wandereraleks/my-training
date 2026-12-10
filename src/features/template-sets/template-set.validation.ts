
import type {
  WorkoutTemplateInput,
} from '../../entities/workout-template/inputs';

import type {
  WorkoutTemplateDetails,
} from '../../entities/workout-template/read-models';

import type {
  TemplateExerciseLibraryItem,
} from '../template-exercises/library.types';

import { resolveSetContext } from './set-context';

import { createSetDrafts } from './set.utils';

import { validateSetDrafts } from './set.validation';

export function validateTemplateSets(
  input: WorkoutTemplateInput,
  libraryItems: TemplateExerciseLibraryItem[],
  initialDetails?: WorkoutTemplateDetails,
): string[] {
  const errors: string[] = [];

  const libraryById = new Map(
    libraryItems.map(item => [
      item.exercise.id,
      item,
    ]),
  );

  const savedById = new Map(
    (initialDetails?.blocks ?? [])
      .flatMap(block => block.exercises)
      .map(item => [
        item.exercise.id,
        item.exercise,
      ]),
  );

  input.blocks.forEach((block, blockIndex) => {
    block.exercises.forEach(
      (exercise, exerciseIndex) => {
        if (exercise.sets.length === 0) {
          return;
        }

        const source =
          exercise.sourceTemplateExerciseId
            ? savedById.get(
                exercise.sourceTemplateExerciseId,
              )
            : undefined;

        const saved =
          source?.exerciseId === exercise.exerciseId
            ? source
            : undefined;

        const libraryItem = libraryById.get(
          exercise.exerciseId,
        );

        const name =
          saved?.exerciseSnapshot.name ??
          libraryItem?.exercise.name ??
          `Упражнение ${exerciseIndex + 1}`;

        const prefix =
          `Блок ${blockIndex + 1}, ` +
          `«${name}»`;

        const context = resolveSetContext({
          exercise,
          blockType: block.blockType,
          rounds: block.rounds,
          libraryItem,
          savedExerciseSnapshot:
            saved?.exerciseSnapshot,
          savedSetupSnapshot:
            saved?.setupId === exercise.setupId
              ? saved?.setupSnapshot
              : undefined,
        });

        if (!context) {
          errors.push(
            `${prefix}: параметры упражнения недоступны`,
          );

          return;
        }

        const drafts = createSetDrafts(
          exercise.sets,
        );

        const issues = validateSetDrafts(
          drafts,
          context,
        );

        for (const issue of issues) {
          const index = drafts.findIndex(
            draft =>
              draft.draftId === issue.draftId,
          );

          const draft = drafts[index];

          const set =
            issue.setIndex !== null
              ? draft?.sets[issue.setIndex]
              : draft?.sets[0];

          const round =
            set?.roundNumber != null
              ? `, раунд ${set.roundNumber}`
              : '';

          const side =
            set?.side === 'LEFT'
              ? ', левая сторона'
              : set?.side === 'RIGHT'
                ? ', правая сторона'
                : '';

          errors.push(
            `${prefix}${round}, ` +
            `подход ${index + 1}${side}: ` +
            issue.message,
          );
        }
      },
    );
  });

  return errors;
}

export function assertValidTemplateSets(
  input: WorkoutTemplateInput,
  libraryItems: TemplateExerciseLibraryItem[],
  initialDetails?: WorkoutTemplateDetails,
): void {
  const errors = validateTemplateSets(
    input,
    libraryItems,
    initialDetails,
  );

  if (errors.length > 0) {
    throw new Error(
      errors[0] +
      (
        errors.length > 1
          ? ` (Всего ошибок: ${errors.length})`
          : ''
      ),
    );
  }
}
