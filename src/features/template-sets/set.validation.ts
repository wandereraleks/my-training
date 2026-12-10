
import type { TemplateSetInput } from '../../entities/workout-template/inputs';

import {
  ExerciseSide,
  IntervalPhase,
  SetType,
} from '../../entities/workout-template/types';

import {
  getSetFieldVisibility,
  isRoundBasedBlock,
} from './set.config';

import type {
  SetContext,
  SetDraft,
  SetValidationIssue,
} from './types';

export function validateSetDrafts(
  drafts: SetDraft[],
  context: SetContext,
): SetValidationIssue[] {
  const issues: SetValidationIssue[] = [];

  const fields = getSetFieldVisibility(context);

  const seenIds = new Set<string>();

  for (const draft of drafts) {
    function addIssue(
      field: SetValidationIssue['field'],
      message: string,
      setIndex: number | null = null,
    ) {
      issues.push({
        draftId: draft.draftId,
        setIndex,
        field,
        message,
      });
    }

    if (seenIds.has(draft.draftId)) {
      addIssue(
        'group',
        'Повторяющийся идентификатор подхода',
      );
    }

    seenIds.add(draft.draftId);

    if (context.exercise.isUnilateral) {
      const validPair =
        draft.sets.length === 2 &&
        draft.sets.filter(
          s => s.side === ExerciseSide.LEFT,
        ).length === 1 &&
        draft.sets.filter(
          s => s.side === ExerciseSide.RIGHT,
        ).length === 1;

      if (!validPair) {
        addIssue(
          'group',
          'Необходима пара LEFT/RIGHT',
        );
      }

      if (
        draft.sets.length === 2 &&
        draft.sets[0].roundNumber !==
          draft.sets[1].roundNumber
      ) {
        addIssue(
          'group',
          'Стороны должны относиться к одному раунду',
        );
      }

      if (
        draft.sets.length === 2 &&
        draft.sets[0].setType !==
          draft.sets[1].setType
      ) {
        addIssue(
          'group',
          'Тип подхода должен совпадать для обеих сторон',
        );
      }

      if (
        draft.sets.length === 2 &&
        draft.sets[0].intervalPhase !==
          draft.sets[1].intervalPhase
      ) {
        addIssue(
          'group',
          'Фаза интервала должна совпадать для обеих сторон',
        );
      }
    } else if (
      draft.sets.length !== 1 ||
      draft.sets[0]?.side !== ExerciseSide.BOTH
    ) {
      addIssue(
        'group',
        'Ожидается один двусторонний подход',
      );
    }

    draft.sets.forEach((set, index) => {
      function numeric(
        field: keyof TemplateSetInput,
        value: number | null,
        min: number,
        integer = false,
      ) {
        if (value === null) {
          return;
        }

        if (
          !Number.isFinite(value) ||
          value < min ||
          (integer && !Number.isSafeInteger(value))
        ) {
          addIssue(
            field,
            'Некорректное числовое значение',
            index,
          );
        }
      }

      numeric(
        'plannedWeightKg',
        set.plannedWeightKg,
        0,
      );

      numeric(
        'weightUnitCount',
        set.weightUnitCount,
        1,
        true,
      );

      numeric('repsMin', set.repsMin, 1, true);
      numeric('repsMax', set.repsMax, 1, true);

      numeric(
        'durationSec',
        set.durationSec,
        1,
        true,
      );

      numeric('distanceM', set.distanceM, 0);
      numeric('speedKmh', set.speedKmh, 0);
      numeric('inclinePct', set.inclinePct, 0);

      numeric(
        'restOverrideSec',
        set.restOverrideSec,
        0,
        true,
      );

      if (
        (set.repsMin === null) !==
        (set.repsMax === null)
      ) {
        addIssue(
          'repsMax',
          'Необходимо заполнить обе границы повторений',
          index,
        );
      }

      if (
        set.repsMin !== null &&
        set.repsMax !== null &&
        set.repsMin > set.repsMax
      ) {
        addIssue(
          'repsMax',
          'Максимум не может быть меньше минимума',
          index,
        );
      }

      if (
        set.setType !== SetType.WARMUP &&
        set.setType !== SetType.WORKING
      ) {
        addIssue(
          'setType',
          'Неизвестный тип подхода',
          index,
        );
      }

      if (isRoundBasedBlock(context.blockType)) {
        if (
          set.roundNumber === null ||
          !Number.isSafeInteger(set.roundNumber) ||
          set.roundNumber < 1 ||
          set.roundNumber > context.rounds
        ) {
          addIssue(
            'roundNumber',
            'Некорректный номер раунда',
            index,
          );
        }
      } else if (set.roundNumber !== null) {
        addIssue(
          'roundNumber',
          'Для этого блока раунд не предусмотрен',
          index,
        );
      }

      if (
        set.intervalPhase !== null &&
        (
          !fields.intervalPhase ||
          (
            set.intervalPhase !== IntervalPhase.WORK &&
            set.intervalPhase !== IntervalPhase.RECOVERY
          )
        )
      ) {
        addIssue(
          'intervalPhase',
          'Некорректная фаза интервала',
          index,
        );
      }

      const compatibility: Array<{
        field: keyof TemplateSetInput;
        allowed: boolean;
      }> = [
        {
          field: 'plannedWeightKg',
          allowed: fields.weight,
        },
        {
          field: 'weightUnitCount',
          allowed: fields.weightUnitCount,
        },
        {
          field: 'repsMin',
          allowed: fields.repetitions,
        },
        {
          field: 'repsMax',
          allowed: fields.repetitions,
        },
        {
          field: 'durationSec',
          allowed: fields.duration,
        },
        {
          field: 'distanceM',
          allowed: fields.distance,
        },
        {
          field: 'speedKmh',
          allowed: fields.speed,
        },
        {
          field: 'inclinePct',
          allowed: fields.incline,
        },
      ];

      for (const item of compatibility) {
        if (
          !item.allowed &&
          set[item.field] !== null
        ) {
          addIssue(
            item.field,
            'Параметр неприменим к упражнению',
            index,
          );
        }
      }
    });
  }

  return issues;
}

export function assertValidSetDrafts(
  drafts: SetDraft[],
  context: SetContext,
): void {
  const issues = validateSetDrafts(
    drafts,
    context,
  );

  if (issues.length > 0) {
    throw new Error(issues[0].message);
  }
}
