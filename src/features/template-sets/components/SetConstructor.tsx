
import { useState } from 'react';

import {
  ChevronDown,
  ChevronUp,
  Copy,
  Plus,
} from 'lucide-react';

import type {
  SetContext,
  SetDraft,
} from '../types';

import {
  isRoundBased,
  getRoundDrafts,
  addRoundSetDraft,
  duplicateRoundSetDraft,
  moveRoundSetDraft,
  applyRoundToAll,
} from '../round.utils';

import {
  validateSetDrafts,
} from '../set.validation';

import BilateralSetCard from './BilateralSetCard';
import UnilateralSetCard from './UnilateralSetCard';
import RoundSelector from './RoundSelector';

type SetConstructorProps = {
  drafts: SetDraft[];
  context: SetContext;
  disabled?: boolean;
  onChange: (drafts: SetDraft[]) => void;
};

export default function SetConstructor({
  drafts,
  context,
  disabled = false,
  onChange,
}: SetConstructorProps) {
  const [isExpanded, setIsExpanded] =
    useState(false);

  const [selectedRound, setSelectedRound] =
    useState(1);

  const [expandedDraftId, setExpandedDraftId] =
    useState<string | null>(null);

  const [actionError, setActionError] =
    useState<string | null>(null);

  const roundBased = isRoundBased(context);

  const activeRound = roundBased
    ? Math.min(
        selectedRound,
        context.rounds,
      )
    : null;

  const visibleDrafts = getRoundDrafts(
    drafts,
    activeRound,
  );

  const validationErrors = validateSetDrafts(
    drafts,
    context,
  );

  function performAction(
    action: () => SetDraft[],
  ) {
    setActionError(null);

    try {
      onChange(action());
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : 'Не удалось изменить подходы',
      );
    }
  }

  function handleAdd() {
    performAction(() => {
      const next = addRoundSetDraft(
        drafts,
        context,
        activeRound,
      );

      const added = getRoundDrafts(
        next,
        activeRound,
      ).at(-1);

      setExpandedDraftId(
        added?.draftId ?? null,
      );

      return next;
    });
  }

  function handleDuplicate(
    draftId: string,
  ) {
    performAction(() => {
      const next = duplicateRoundSetDraft(
        drafts,
        draftId,
      );

      const index = next.findIndex(
        draft => draft.draftId === draftId,
      );

      setExpandedDraftId(
        next[index + 1]?.draftId ?? null,
      );

      return next;
    });
  }

  function handleUpdate(
    updated: SetDraft,
  ) {
    performAction(() =>
      drafts.map(draft =>
        draft.draftId === updated.draftId
          ? updated
          : draft,
      ),
    );
  }

  function handleRemove(
    draftId: string,
  ) {
    performAction(() => {
      if (expandedDraftId === draftId) {
        setExpandedDraftId(null);
      }

      return drafts.filter(
        draft => draft.draftId !== draftId,
      );
    });
  }

  function handleApplyToAll() {
    if (
      activeRound === null ||
      visibleDrafts.length === 0
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Заменить подходы всех остальных раундов параметрами раунда ${activeRound}?`,
    );

    if (!confirmed) {
      return;
    }

    performAction(() =>
      applyRoundToAll(
        drafts,
        context,
        activeRound,
      ),
    );
  }

  return (
    <section className="set-constructor">
      <button
        type="button"
        className="set-constructor-toggle"
        disabled={disabled}
        aria-expanded={isExpanded}
        onClick={() =>
          setIsExpanded(value => !value)
        }
      >
        <span>
          <strong>Подходы</strong>

          <span className="set-constructor-count">
            {' '}({drafts.length})
          </span>
        </span>

        {isExpanded
          ? <ChevronUp size={18} />
          : <ChevronDown size={18} />}
      </button>

      {validationErrors.length > 0 && (
        <div
          className="set-field-error"
          role="alert"
        >
          Проверь параметры подходов.
          Ошибок: {validationErrors.length}
        </div>
      )}

      {isExpanded && (
        <div className="set-constructor-content">
          {roundBased && activeRound !== null && (
            <RoundSelector
              rounds={context.rounds}
              activeRound={activeRound}
              drafts={drafts}
              disabled={disabled}
              onChange={round => {
                setSelectedRound(round);
                setExpandedDraftId(null);
                setActionError(null);
              }}
            />
          )}

          {visibleDrafts.length === 0 && (
            <div className="set-empty-state">
              Подходы пока не добавлены.
            </div>
          )}

          <div className="set-constructor-list">
            {visibleDrafts.map((draft, index) => {
              const props = {
                draft,
                context,
                number: index + 1,
                isExpanded:
                  expandedDraftId === draft.draftId,
                canMoveUp: index > 0,
                canMoveDown:
                  index < visibleDrafts.length - 1,
                disabled,
                onToggle: () =>
                  setExpandedDraftId(current =>
                    current === draft.draftId
                      ? null
                      : draft.draftId,
                  ),
                onChange: handleUpdate,
                onMoveUp: () =>
                  performAction(() =>
                    moveRoundSetDraft(
                      drafts,
                      draft.draftId,
                      -1,
                    ),
                  ),
                onMoveDown: () =>
                  performAction(() =>
                    moveRoundSetDraft(
                      drafts,
                      draft.draftId,
                      1,
                    ),
                  ),
                onDuplicate: () =>
                  handleDuplicate(draft.draftId),
                onRemove: () =>
                  handleRemove(draft.draftId),
              };

              return context.exercise.isUnilateral
                ? (
                    <UnilateralSetCard
                      key={draft.draftId}
                      {...props}
                    />
                  )
                : (
                    <BilateralSetCard
                      key={draft.draftId}
                      {...props}
                    />
                  );
            })}
          </div>

          <button
            type="button"
            className="set-add-button"
            disabled={disabled}
            onClick={handleAdd}
          >
            <Plus size={18} />
            Добавить подход
          </button>

          {roundBased && context.rounds > 1 && (
            <button
              type="button"
              className="set-apply-round-button"
              disabled={
                disabled ||
                visibleDrafts.length === 0
              }
              onClick={handleApplyToAll}
            >
              <Copy size={18} />
              Применить ко всем раундам
            </button>
          )}

          {actionError && (
            <div
              className="set-field-error"
              role="alert"
            >
              {actionError}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
