import type {
  WorkoutTemplateDetails,
} from './read-models';

import type { TemplateSet } from './model';

import type { ExerciseSnapshot } from './snapshots';

import type {
  ReadinessIssue,
  TemplateReadinessResult,
} from './readiness.types';

import { ReadinessSeverity } from './readiness.types';

function isPositive(
  value: number | null,
): boolean {
  return value !== null &&
    Number.isFinite(value) &&
    value > 0;
}

function isNonNegative(
  value: number | null,
): boolean {
  return value !== null &&
    Number.isFinite(value) &&
    value >= 0;
}

function hasRepetitions(
  set: TemplateSet,
): boolean {
  return set.repsMin !== null &&
    set.repsMax !== null &&
    Number.isInteger(set.repsMin) &&
    Number.isInteger(set.repsMax) &&
    set.repsMin > 0 &&
    set.repsMax >= set.repsMin;
}

export function hasRequiredSetParameters(
  set: TemplateSet,
  exercise: ExerciseSnapshot,
): boolean {
  const hasReps = hasRepetitions(set);

  const hasDuration = isPositive(
    set.durationSec,
  );

  const hasDistance = isPositive(
    set.distanceM,
  );

  if (set.intervalPhase === 'RECOVERY') {
    return hasDuration;
  }

  switch (exercise.loadType) {
    case 'EXTERNAL_WEIGHT':
    case 'ASSISTED':
      return (
        isNonNegative(set.plannedWeightKg) &&
        (hasReps || hasDuration) &&
        (
          exercise.weightMode !== 'PER_HAND' ||
          (
            set.weightUnitCount !== null &&
            Number.isInteger(set.weightUnitCount) &&
            set.weightUnitCount > 0
          )
        )
      );

    case 'BODYWEIGHT':
    case 'NONE':
      return hasReps || hasDuration;

    case 'TIME':
      return hasDuration;

    case 'DISTANCE':
      return hasDistance;

    default:
      return false;
  }
}

export function buildReadinessResult(
  issues: ReadinessIssue[],
): TemplateReadinessResult {
  const errors = issues.filter(
    issue => issue.severity ===
      ReadinessSeverity.ERROR,
  );

  const warnings = issues.filter(
    issue => issue.severity ===
      ReadinessSeverity.WARNING,
  );

  return {
    isReady: errors.length === 0,
    errors,
    warnings,
  };
}

export function validateTemplateReadiness(
  details: WorkoutTemplateDetails,
): TemplateReadinessResult {
  const issues: ReadinessIssue[] = [];

  const error = (
    code: string,
    message: string,
    context: Partial<
      Pick<
        ReadinessIssue,
        | 'blockId'
        | 'templateExerciseId'
        | 'templateSetId'
      >
    > = {},
  ) => {
    issues.push({
      code,
      message,
      severity: ReadinessSeverity.ERROR,
      ...context,
    });
  };

  if (details.template.isArchived) {
    error(
      'TEMPLATE_ARCHIVED',
      'Шаблон находится в архиве.',
    );
  }

  if (details.blocks.length === 0) {
    error(
      'NO_BLOCKS',
      'Добавьте хотя бы один блок.',
    );
  }

  for (const { block, exercises } of details.blocks) {
    const blockContext = {
      blockId: block.id,
    };

    const roundBased = [
      'CIRCUIT',
      'SUPERSET',
      'INTERVAL',
    ].includes(block.blockType);

    if (
      exercises.length === 0 &&
      block.blockType !== 'STRETCHING'
    ) {
      error(
        'EMPTY_BLOCK',
        `Блок «${block.name}» не содержит упражнений.`,
        blockContext,
      );
    }

    if (
      block.blockType === 'SUPERSET' &&
      exercises.length !== 2
    ) {
      error(
        'INVALID_SUPERSET',
        `Суперсет «${block.name}» должен содержать два упражнения.`,
        blockContext,
      );
    }

    if (
      block.blockType === 'CIRCUIT' &&
      exercises.length < 2
    ) {
      error(
        'INVALID_CIRCUIT',
        `Круговой блок «${block.name}» должен содержать минимум два упражнения.`,
        blockContext,
      );
    }

    if (
      !Number.isInteger(block.rounds) ||
      block.rounds < 1 ||
      (!roundBased && block.rounds !== 1)
    ) {
      error(
        'INVALID_ROUNDS',
        `Некорректное количество раундов в блоке «${block.name}».`,
        blockContext,
      );
    }

    for (const { exercise, sets } of exercises) {
      const snapshot = exercise.exerciseSnapshot;

      const context = {
        ...blockContext,
        templateExerciseId: exercise.id,
      };

      if (sets.length === 0) {
        error(
          'NO_SETS',
          `Добавьте подходы для «${snapshot.name}».`,
          context,
        );
      }

      if (
        roundBased &&
        Number.isInteger(block.rounds) &&
        block.rounds > 0
      ) {
        const rounds = new Set(
          sets.map(set => set.roundNumber),
        );

        if (
          rounds.size !== block.rounds ||
          [...rounds].some(round =>
            round === null ||
            !Number.isInteger(round) ||
            round < 1 ||
            round > block.rounds
          )
        ) {
          error(
            'INCOMPLETE_ROUNDS',
            `Не все раунды заполнены для «${snapshot.name}».`,
            context,
          );
        }
      }

      const pairs = new Map<string, TemplateSet[]>();

      for (const set of sets) {
        const setContext = {
          ...context,
          templateSetId: set.id,
        };

        if (
          !hasRequiredSetParameters(set, snapshot)
        ) {
          error(
            'MISSING_SET_PARAMETERS',
            `Заполните параметры подхода ${set.setNumber} упражнения «${snapshot.name}».`,
            setContext,
          );
        }

        if (
          roundBased
            ? (
                set.roundNumber === null ||
                !Number.isInteger(set.roundNumber) ||
                set.roundNumber < 1 ||
                set.roundNumber > block.rounds
              )
            : set.roundNumber !== null
        ) {
          error(
            'INVALID_SET_ROUND',
            `Некорректный раунд подхода ${set.setNumber}.`,
            setContext,
          );
        }

        if (
          block.blockType === 'INTERVAL'
            ? (
                set.intervalPhase !== 'WORK' &&
                set.intervalPhase !== 'RECOVERY'
              )
            : set.intervalPhase !== null
        ) {
          error(
            'INVALID_INTERVAL_PHASE',
            `Некорректная фаза подхода ${set.setNumber}.`,
            setContext,
          );
        }

        if (snapshot.isUnilateral) {
          if (
            !['LEFT', 'RIGHT'].includes(set.side) ||
            set.pairNumber === null ||
            !Number.isInteger(set.pairNumber) ||
            set.pairNumber < 1
          ) {
            error(
              'INVALID_UNILATERAL_SET',
              `Некорректная сторона подхода ${set.setNumber}.`,
              setContext,
            );

            continue;
          }

          const key =
            `${set.roundNumber}:${set.pairNumber}`;

          const pair = pairs.get(key) ?? [];

          pair.push(set);
          pairs.set(key, pair);
        } else if (
          set.side !== 'BOTH' ||
          set.pairNumber !== null
        ) {
          error(
            'INVALID_BILATERAL_SET',
            `Некорректная сторона подхода ${set.setNumber}.`,
            setContext,
          );
        }
      }

      for (const pair of pairs.values()) {
        if (
          pair.length !== 2 ||
          !pair.some(s => s.side === 'LEFT') ||
          !pair.some(s => s.side === 'RIGHT') ||
          pair[0]?.setType !== pair[1]?.setType ||
          pair[0]?.intervalPhase !== pair[1]?.intervalPhase
        ) {
          error(
            'INCOMPLETE_PAIR',
            `Не заполнена пара подходов для «${snapshot.name}».`,
            context,
          );
        }
      }
    }
  }

  return buildReadinessResult(issues);
}
