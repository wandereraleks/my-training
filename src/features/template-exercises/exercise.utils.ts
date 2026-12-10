
import type {
  UUID,
} from '../../entities/base';

import type {
  Exercise,
} from '../../entities/exercise/model';

import type {
  ExerciseSetup,
} from '../../entities/exercise/setup';

import type {
  TemplateExerciseInput,
} from '../../entities/workout-template/inputs';

import type {
  BlockType,
} from '../../entities/workout-template/types';

import type {
  TemplateExerciseDraft,
} from './types';

import {
  canAddExercise,
} from './exercise.config';

export function getDefaultSetupId(
  exercise: Exercise,
  setups: ExerciseSetup[],
): UUID | null {
  const defaultSetup = setups.find(
    setup =>
      setup.exerciseId === exercise.id &&
      setup.ownerId === exercise.ownerId &&
      setup.isDefault &&
      !setup.isArchived,
  );

  return defaultSetup?.id ?? null;
}

export function createTemplateExercise(
  exercise: Exercise,
  setups: ExerciseSetup[] = [],
): TemplateExerciseInput {
  if (exercise.isArchived) {
    throw new Error(
      'Архивное упражнение нельзя добавить в шаблон',
    );
  }

  return {
    exerciseId: exercise.id,
    setupId: getDefaultSetupId(exercise, setups),
    restOverrideSec: null,
    notes: '',
    sets: [],
  };
}

export function createExerciseDraft(
  exercise: TemplateExerciseInput,
): TemplateExerciseDraft {
  return {
    draftId: crypto.randomUUID(),
    exercise: structuredClone(exercise),
  };
}

export function createExerciseDrafts(
  exercises: TemplateExerciseInput[],
): TemplateExerciseDraft[] {
  return exercises.map(createExerciseDraft);
}

export function addExerciseDraft(
  drafts: TemplateExerciseDraft[],
  blockType: BlockType,
  exercise: Exercise,
  setups: ExerciseSetup[] = [],
): TemplateExerciseDraft[] {
  if (!canAddExercise(blockType, drafts.length)) {
    throw new Error(
      'Достигнуто максимальное количество упражнений в блоке',
    );
  }

  const input = createTemplateExercise(
    exercise,
    setups,
  );

  return [
    ...drafts,
    createExerciseDraft(input),
  ];
}

export function updateExerciseDraft(
  drafts: TemplateExerciseDraft[],
  draftId: string,
  changes: Partial<
    Pick<
      TemplateExerciseInput,
      | 'setupId'
      | 'restOverrideSec'
      | 'notes'
      | 'refreshExerciseSnapshot'
      | 'refreshSetupSnapshot'
    >
  >,
): TemplateExerciseDraft[] {
  const rest = changes.restOverrideSec;

  if (
    rest !== undefined &&
    rest !== null &&
    (
      !Number.isSafeInteger(rest) ||
      rest < 0
    )
  ) {
    throw new Error(
      'Время отдыха должно быть целым неотрицательным числом',
    );
  }

  return drafts.map(draft =>
    draft.draftId === draftId
      ? {
          ...draft,
          exercise: {
            ...draft.exercise,
            ...changes,
          },
        }
      : draft,
  );
}

export function removeExerciseDraft(
  drafts: TemplateExerciseDraft[],
  draftId: string,
): TemplateExerciseDraft[] {
  return drafts.filter(
    draft => draft.draftId !== draftId,
  );
}

export function replaceExerciseDraft(
  drafts: TemplateExerciseDraft[],
  draftId: string,
  exercise: Exercise,
  setups: ExerciseSetup[] = [],
): TemplateExerciseDraft[] {
  const target = drafts.find(
    draft => draft.draftId === draftId,
  );

  if (!target) {
    throw new Error('Упражнение не найдено');
  }

  if (target.exercise.exerciseId === exercise.id) {
    return drafts;
  }

  const replacement = createTemplateExercise(
    exercise,
    setups,
  );

  return drafts.map(draft =>
    draft.draftId === draftId
      ? createExerciseDraft(replacement)
      : draft,
  );
}

export function moveExerciseDraft(
  drafts: TemplateExerciseDraft[],
  fromIndex: number,
  toIndex: number,
): TemplateExerciseDraft[] {
  if (
    !Number.isInteger(fromIndex) ||
    !Number.isInteger(toIndex) ||
    fromIndex < 0 ||
    fromIndex >= drafts.length ||
    toIndex < 0 ||
    toIndex >= drafts.length ||
    fromIndex === toIndex
  ) {
    return drafts;
  }

  const result = [...drafts];

  const [moved] = result.splice(fromIndex, 1);

  result.splice(toIndex, 0, moved);

  return result;
}

export function normalizeExerciseDrafts(
  drafts: TemplateExerciseDraft[],
): TemplateExerciseInput[] {
  return drafts.map(draft => ({
    ...structuredClone(draft.exercise),
    notes: draft.exercise.notes.trim(),
  }));
}
