
import type { UUID } from '../../entities/base';

import type {
  WorkoutTemplateInput,
} from '../../entities/workout-template/inputs';

import type {
  WorkoutTemplateDetails,
} from '../../entities/workout-template/read-models';

import {
  workoutTemplateRepository,
} from '../../db/repositories/workout-template.repository';

class TemplateService {
  async getDetails(
    userId: UUID,
    templateId: UUID,
  ): Promise<WorkoutTemplateDetails> {
    const details = await workoutTemplateRepository.getById(
      userId,
      templateId,
    );

    if (!details) {
      throw new Error('Шаблон не найден');
    }

    return details;
  }

  async create(
    userId: UUID,
    input: WorkoutTemplateInput,
  ): Promise<WorkoutTemplateDetails> {
    return workoutTemplateRepository.create(userId, input);
  }

  async update(
    userId: UUID,
    templateId: UUID,
    expectedVersionId: UUID,
    input: WorkoutTemplateInput,
    changeReason?: string,
  ): Promise<WorkoutTemplateDetails> {
    return workoutTemplateRepository.update(
      userId,
      templateId,
      {
        ...input,
        expectedVersionId,
        changeReason,
      },
    );
  }
}

export const templateService = new TemplateService();
