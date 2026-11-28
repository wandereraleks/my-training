
import { db } from '../database';

import type { UUID } from '../../entities/base';

import {
  createOwnedEntity,
  now,
} from '../../shared/lib/entity';

import type {
  WorkoutTemplate,
  TemplateVersion,
} from '../../entities/workout-template/model';

import type {
  UpdateWorkoutTemplateInput,
} from '../../entities/workout-template/inputs';

import type {
  WorkoutTemplateDetails,
} from '../../entities/workout-template/read-models';

import {
  validateUpdateTemplate,
} from '../../entities/workout-template/validation';

import {
  getTemplateWriteTables,
  buildTemplateVersion,
  persistTemplateVersion,
} from './workout-template-create';

import {
  areTemplateVersionsEqual,
} from './workout-template-compare';

type ReadTemplate = (
  userId: UUID,
  templateId: UUID,
) => Promise<WorkoutTemplateDetails | undefined>;

export async function updateWorkoutTemplate(
  userId: UUID,
  templateId: UUID,
  input: UpdateWorkoutTemplateInput,
  readTemplate: ReadTemplate,
): Promise<WorkoutTemplateDetails> {
  validateUpdateTemplate(input);

  return db.transaction(
    'rw',
    getTemplateWriteTables(),
    async () => {
      const current = await readTemplate(
        userId,
        templateId,
      );

      if (!current) {
        throw new Error('Шаблон не найден');
      }

      if (current.template.isArchived) {
        throw new Error(
          'Перед редактированием восстановите шаблон',
        );
      }

      if (
        current.version.id !== input.expectedVersionId
      ) {
        throw new Error(
          'Шаблон уже изменён. Откройте актуальную версию',
        );
      }

      const versionBase = createOwnedEntity(userId);

      const version: TemplateVersion = {
        ...versionBase,
        templateId,
        versionNumber:
          current.version.versionNumber + 1,
        name: input.name.trim(),
        workoutType: input.workoutType,
        description: input.description.trim(),
        changeReason:
          input.changeReason?.trim() ||
          'Редактирование шаблона',
      };

      const template: WorkoutTemplate = {
        ...current.template,
        currentVersionId: version.id,
        updatedAt: now(),
        updatedBy: userId,
      };

      const candidate = await buildTemplateVersion(
        userId,
        template,
        version,
        input,
        current,
      );

      if (
        areTemplateVersionsEqual(current, candidate)
      ) {
        return current;
      }

      await persistTemplateVersion(candidate);

      await db.workoutTemplates.put(template);

      return candidate;
    },
  );
}
