
import { useState } from 'react';

import type {
  TemplateSetInput,
} from '../../../entities/workout-template/inputs';

import type {
  SetContext,
  SetDraft,
} from '../types';

import {
  createSetDrafts,
  normalizeSetDrafts,
} from '../set.utils';

import SetConstructor from './SetConstructor';

import '../template-sets.css';

type ExerciseSetEditorProps = {
  sets: TemplateSetInput[];
  context: SetContext;
  disabled?: boolean;
  onChange: (sets: TemplateSetInput[]) => void;
};

type EditorState = {
  source: TemplateSetInput[];
  drafts: SetDraft[];
};

function reconcileDrafts(
  previous: SetDraft[],
  sets: TemplateSetInput[],
): SetDraft[] {
  const next = createSetDrafts(sets);

  const available = [...previous];

  return next.map(draft => {
    const signature = JSON.stringify(draft.sets);

    const index = available.findIndex(
      candidate =>
        JSON.stringify(candidate.sets) === signature,
    );

    if (index === -1) {
      return draft;
    }

    const [existing] = available.splice(index, 1);

    return {
      ...draft,
      draftId: existing.draftId,
    };
  });
}

export default function ExerciseSetEditor({
  sets,
  context,
  disabled = false,
  onChange,
}: ExerciseSetEditorProps) {
  const [state, setState] = useState<EditorState>(
    () => ({
      source: sets,
      drafts: createSetDrafts(sets),
    }),
  );

  let current = state;

  if (state.source !== sets) {
    const sameContent =
      JSON.stringify(state.source) ===
      JSON.stringify(sets);

    current = {
      source: sets,
      drafts: sameContent
        ? state.drafts
        : reconcileDrafts(state.drafts, sets),
    };

    setState(current);
  }

  function handleChange(nextDrafts: SetDraft[]) {
    if (disabled) {
      return;
    }

    const normalized =
      normalizeSetDrafts(nextDrafts);

    setState({
      source: normalized,
      drafts: nextDrafts,
    });

    onChange(normalized);
  }

  return (
    <SetConstructor
      drafts={current.drafts}
      context={context}
      disabled={disabled}
      onChange={handleChange}
    />
  );
}
