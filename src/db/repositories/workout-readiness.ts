import { db } from '../database';

import type { UUID } from '../../entities/base';

import type {
  WorkoutTemplateDetails,
} from '../../entities/workout-template/read-models';

import type {
  ReadinessIssue,
  TemplateReadinessResult,
} from '../../entities/workout-template/readiness.types';

import {
  ReadinessSeverity,
} from '../../entities/workout-template/readiness.types';

import {
  validateTemplateReadiness,
  buildReadinessResult,
} from '../../entities/workout-template/readiness';

import {
  workoutTemplateRepository,
} from './workout-template.repository';

export async function checkWorkoutSourceReadiness(
  userId: UUID,
  details: WorkoutTemplateDetails,
): Promise<TemplateReadinessResult> {
  const structural =
    validateTemplateReadiness(details);

  const issues: ReadinessIssue[] = [
    ...structural.errors,
    ...structural.warnings,
  ];

  for (const { block, exercises } of details.blocks) {
    for (const { exercise } of exercises) {
      const context = {
        blockId: block.id,
        templateExerciseId: exercise.id,
      };

      const name =
        exercise.exerciseSnapshot.name;

      const current = await db.exercises.get(
        exercise.exerciseId,
      );

      if (!current || current.ownerId !== userId) {
        issues.push({
          ...context,
          code: 'EXERCISE_UNAVAILABLE',
          severity: ReadinessSeverity.ERROR,
          message: `Упражнение «${name}» недоступно.`,
        });
      } else if (current.isArchived) {
        issues.push({
          ...context,
          code: 'EXERCISE_ARCHIVED',
          severity: ReadinessSeverity.WARNING,
          message: `Упражнение «${name}» находится в архиве.`,
        });
      }

      if (exercise.setupId === null) {
        continue;
      }

      if (!exercise.setupSnapshot) {
        issues.push({
          ...context,
          code: 'SETUP_SNAPSHOT_MISSING',
          severity: ReadinessSeverity.ERROR,
          message: `Отсутствует снимок настройки для «${name}».`,
        });

        continue;
      }

      const setup = await db.exerciseSetups.get(
        exercise.setupId,
      );

      if (
        !setup ||
        setup.ownerId !== userId ||
        setup.exerciseId !== exercise.exerciseId
      ) {
        issues.push({
          ...context,
          code: 'SETUP_UNAVAILABLE',
          severity: ReadinessSeverity.WARNING,
          message: `Настройка для «${name}» недоступна. Будет использован сохранённый снимок.`,
        });
      } else if (setup.isArchived) {
        issues.push({
          ...context,
          code: 'SETUP_ARCHIVED',
          severity: ReadinessSeverity.WARNING,
          message: `Настройка для «${name}» находится в архиве.`,
        });
      }
    }
  }

  return buildReadinessResult(issues);
}

export async function getWorkoutTemplateReadiness(
  userId: UUID,
  templateVersionId: UUID,
): Promise<TemplateReadinessResult> {
  return db.transaction(
    'r',
    [
      db.workoutTemplates,
      db.templateVersions,
      db.templateBlocks,
      db.templateExercises,
      db.templateSets,
      db.exercises,
      db.exerciseSetups,
    ],
    async () => {
      const details =
        await workoutTemplateRepository
          .getVersionById(
            userId,
            templateVersionId,
          );

      if (!details) {
        return buildReadinessResult([{
          code: 'TEMPLATE_NOT_FOUND',
          severity: ReadinessSeverity.ERROR,
          message: 'Версия шаблона не найдена.',
        }]);
      }

      return checkWorkoutSourceReadiness(
        userId,
        details,
      );
    },
  );
}
