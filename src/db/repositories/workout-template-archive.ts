
import { db } from '../database';

import type { UUID } from '../../entities/base';

import type {
  WorkoutTemplate,
} from '../../entities/workout-template/model';

import { now } from '../../shared/lib/entity';

export async function setWorkoutTemplateArchived(
  userId: UUID,
  templateId: UUID,
  isArchived: boolean,
): Promise<WorkoutTemplate> {
  return db.transaction(
    'rw',
    db.workoutTemplates,
    async () => {
      const template =
        await db.workoutTemplates.get(templateId);

      if (!template || template.ownerId !== userId) {
        throw new Error('Шаблон не найден');
      }

      if (template.isArchived === isArchived) {
        return template;
      }

      const updated: WorkoutTemplate = {
        ...template,
        isArchived,
        updatedAt: now(),
        updatedBy: userId,
      };

      await db.workoutTemplates.put(updated);

      return updated;
    },
  );
}
