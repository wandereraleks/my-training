
import { useState } from 'react';

import {
  ArrowDown,
  ArrowUp,
} from 'lucide-react';

import {
  ExerciseSide,
} from '../../../entities/workout-template/types';

import type {
  SetContext,
  SetDraft,
} from '../types';

import {
  getPairSides,
  updatePairSide,
  copyPairSide,
  arePairSideValuesEqual,
} from '../pair.utils';

import type {
  PairSide,
  PairSidePatch,
} from '../pair.utils';

import SetFields from './SetFields';

type UnilateralSetFieldsProps = {
  draft: SetDraft;
  context: SetContext;
  disabled?: boolean;
  onChange: (draft: SetDraft) => void;
};

export default function UnilateralSetFields({
  draft,
  context,
  disabled = false,
  onChange,
}: UnilateralSetFieldsProps) {
  const { left, right } = getPairSides(draft);

  const [leftRevision, setLeftRevision] =
    useState(0);

  const [rightRevision, setRightRevision] =
    useState(0);

  const equal = arePairSideValuesEqual(draft);

  function handleSideChange(
    side: PairSide,
    patch: PairSidePatch,
  ) {
    onChange(
      updatePairSide(draft, side, patch),
    );
  }

  function handleCopy(sourceSide: PairSide) {
    const sourceLabel =
      sourceSide === ExerciseSide.LEFT
        ? 'левой'
        : 'правой';

    const targetLabel =
      sourceSide === ExerciseSide.LEFT
        ? 'правой'
        : 'левой';

    if (
      !equal &&
      !window.confirm(
        `Заменить параметры ${targetLabel} стороны параметрами ${sourceLabel} стороны?`,
      )
    ) {
      return;
    }

    onChange(
      copyPairSide(draft, sourceSide),
    );

    if (sourceSide === ExerciseSide.LEFT) {
      setRightRevision(value => value + 1);
    } else {
      setLeftRevision(value => value + 1);
    }
  }

  return (
    <div className="unilateral-set-fields">
      <section className="set-side-section">
        <h4 className="set-side-heading">
          Левая сторона
        </h4>

        <SetFields
          key={`${draft.draftId}:LEFT:${leftRevision}`}
          set={left}
          context={context}
          disabled={disabled}
          onChange={patch =>
            handleSideChange(
              ExerciseSide.LEFT,
              patch,
            )
          }
        />
      </section>

      <div className="set-copy-side-actions">
        <button
          type="button"
          className="set-copy-side-button"
          disabled={disabled || equal}
          onClick={() =>
            handleCopy(ExerciseSide.LEFT)
          }
        >
          <ArrowDown size={16} />
          L → R
        </button>

        <button
          type="button"
          className="set-copy-side-button"
          disabled={disabled || equal}
          onClick={() =>
            handleCopy(ExerciseSide.RIGHT)
          }
        >
          <ArrowUp size={16} />
          R → L
        </button>
      </div>

      <section className="set-side-section">
        <h4 className="set-side-heading">
          Правая сторона
        </h4>

        <SetFields
          key={`${draft.draftId}:RIGHT:${rightRevision}`}
          set={right}
          context={context}
          disabled={disabled}
          onChange={patch =>
            handleSideChange(
              ExerciseSide.RIGHT,
              patch,
            )
          }
        />
      </section>
    </div>
  );
}
