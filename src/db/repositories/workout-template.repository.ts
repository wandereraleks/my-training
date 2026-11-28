
import { db } from '../database';

import type { UUID } from '../../entities/base';

import type {
  WorkoutTemplate,
  TemplateVersion,
} from '../../entities/workout-template/model';

import type {
  CreateWorkoutTemplateInput,
  UpdateWorkoutTemplateInput,
} from '../../entities/workout-template/inputs';

import type {
  WorkoutTemplateListItem,
  WorkoutTemplateDetails,
  TemplateBlockDetails,
  TemplateExerciseDetails,
} from '../../entities/workout-template/read-models';

import {
  createWorkoutTemplate,
} from './workout-template-create';

import {
  updateWorkoutTemplate,
} from './workout-template-update';

import {
  setWorkoutTemplateArchived,
} from './workout-template-archive';

export interface WorkoutTemplateListOptions {
  includeArchived?: boolean;
}

export class WorkoutTemplateRepository {
  async getAll(
    userId: UUID,
    options: WorkoutTemplateListOptions = {},
  ): Promise<WorkoutTemplateListItem[]> {
    return db.transaction(
      'r',
      [
        db.workoutTemplates,
        db.templateVersions,
        db.templateBlocks,
        db.templateExercises,
        db.templateSets,
      ],
      async () => {
        const templates = await db.workoutTemplates
          .where('ownerId')
          .equals(userId)
          .toArray();

        const visibleTemplates = templates.filter(
          template =>
            options.includeArchived || !template.isArchived,
        );

        const items: WorkoutTemplateListItem[] = [];

        for (const template of visibleTemplates) {
          const currentVersion =
            await this.readCurrentVersion(userId, template);

          const details = await this.readVersionDetails(
            userId,
            template,
            currentVersion,
          );

          const exerciseCount = details.blocks.reduce(
            (count, block) => count + block.exercises.length,
            0,
          );

          const setCount = details.blocks.reduce(
            (count, block) =>
              count +
              block.exercises.reduce(
                (sum, exercise) => sum + exercise.sets.length,
                0,
              ),
            0,
          );

          items.push({
            template,
            currentVersion,
            blockCount: details.blocks.length,
            exerciseCount,
            setCount,
          });
        }

        return items.sort((a, b) =>
          a.currentVersion.name.localeCompare(
            b.currentVersion.name,
            'ru',
          ) ||
          a.template.id.localeCompare(b.template.id),
        );
      },
    );
  }

  async getById(
    userId: UUID,
    templateId: UUID,
  ): Promise<WorkoutTemplateDetails | undefined> {
    return db.transaction(
      'r',
      [
        db.workoutTemplates,
        db.templateVersions,
        db.templateBlocks,
        db.templateExercises,
        db.templateSets,
      ],
      async () => {
        const template =
          await db.workoutTemplates.get(templateId);

        if (!template || template.ownerId !== userId) {
          return undefined;
        }

        const version = await this.readCurrentVersion(
          userId,
          template,
        );

        return this.readVersionDetails(
          userId,
          template,
          version,
        );
      },
    );
  }

  async getVersionById(
    userId: UUID,
    versionId: UUID,
  ): Promise<WorkoutTemplateDetails | undefined> {
    return db.transaction(
      'r',
      [
        db.workoutTemplates,
        db.templateVersions,
        db.templateBlocks,
        db.templateExercises,
        db.templateSets,
      ],
      async () => {
        const version =
          await db.templateVersions.get(versionId);

        if (!version || version.ownerId !== userId) {
          return undefined;
        }

        const template = await db.workoutTemplates.get(
          version.templateId,
        );

        if (!template || template.ownerId !== userId) {
          throw new Error(
            `Нарушена целостность версии: ${version.id}`,
          );
        }

        return this.readVersionDetails(
          userId,
          template,
          version,
        );
      },
    );
  }

  async getVersions(
    userId: UUID,
    templateId: UUID,
  ): Promise<TemplateVersion[]> {
    return db.transaction(
      'r',
      [db.workoutTemplates, db.templateVersions],
      async () => {
        const template =
          await db.workoutTemplates.get(templateId);

        if (!template || template.ownerId !== userId) {
          return [];
        }

        const versions = await db.templateVersions
          .where('templateId')
          .equals(templateId)
          .toArray();

        for (const version of versions) {
          if (version.ownerId !== userId) {
            throw new Error(
              `Нарушена принадлежность версии: ${version.id}`,
            );
          }
        }

        if (
          !versions.some(
            version =>
              version.id === template.currentVersionId,
          )
        ) {
          throw new Error(
            `Текущая версия шаблона не найдена: ${template.id}`,
          );
        }

        return versions.sort(
          (a, b) => b.versionNumber - a.versionNumber,
        );
      },
    );
  }

  async create(
    userId: UUID,
    input: CreateWorkoutTemplateInput,
  ): Promise<WorkoutTemplateDetails> {
    return createWorkoutTemplate(userId, input);
  }

  async update(
    userId: UUID,
    templateId: UUID,
    input: UpdateWorkoutTemplateInput,
  ): Promise<WorkoutTemplateDetails> {
    return updateWorkoutTemplate(
      userId,
      templateId,
      input,
      (ownerId, id) => this.getById(ownerId, id),
    );
  }

  async archive(
    userId: UUID,
    templateId: UUID,
  ): Promise<WorkoutTemplate> {
    return setWorkoutTemplateArchived(
      userId,
      templateId,
      true,
    );
  }

  async restore(
    userId: UUID,
    templateId: UUID,
  ): Promise<WorkoutTemplate> {
    return setWorkoutTemplateArchived(
      userId,
      templateId,
      false,
    );
  }

  private async readCurrentVersion(
    userId: UUID,
    template: WorkoutTemplate,
  ): Promise<TemplateVersion> {
    const version = await db.templateVersions.get(
      template.currentVersionId,
    );

    if (
      !version ||
      version.ownerId !== userId ||
      version.templateId !== template.id
    ) {
      throw new Error(
        `Нарушена целостность текущей версии шаблона: ${template.id}`,
      );
    }

    return version;
  }

  private async readVersionDetails(
    userId: UUID,
    template: WorkoutTemplate,
    version: TemplateVersion,
  ): Promise<WorkoutTemplateDetails> {
    if (
      template.ownerId !== userId ||
      version.ownerId !== userId ||
      version.templateId !== template.id
    ) {
      throw new Error(
        'Нарушена целостность структуры шаблона',
      );
    }

    const blocks = await db.templateBlocks
      .where('templateVersionId')
      .equals(version.id)
      .toArray();

    blocks.sort((a, b) => a.sortOrder - b.sortOrder);

    const blockDetails: TemplateBlockDetails[] = [];

    for (const block of blocks) {
      if (block.ownerId !== userId) {
        throw new Error(
          `Нарушена принадлежность блока: ${block.id}`,
        );
      }

      const exercises = await db.templateExercises
        .where('blockId')
        .equals(block.id)
        .toArray();

      exercises.sort(
        (a, b) => a.sortOrder - b.sortOrder,
      );

      const exerciseDetails: TemplateExerciseDetails[] = [];

      for (const exercise of exercises) {
        if (exercise.ownerId !== userId) {
          throw new Error(
            `Нарушена принадлежность упражнения: ${exercise.id}`,
          );
        }

        const sets = await db.templateSets
          .where('templateExerciseId')
          .equals(exercise.id)
          .toArray();

        for (const set of sets) {
          if (set.ownerId !== userId) {
            throw new Error(
              `Нарушена принадлежность подхода: ${set.id}`,
            );
          }
        }

        sets.sort(
          (a, b) => a.setNumber - b.setNumber,
        );

        exerciseDetails.push({
          exercise,
          sets,
        });
      }

      blockDetails.push({
        block,
        exercises: exerciseDetails,
      });
    }

    return {
      template,
      version,
      blocks: blockDetails,
    };
  }
}

export const workoutTemplateRepository =
  new WorkoutTemplateRepository();
