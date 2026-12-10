
import type { SetDraft } from '../types';

import {
  getRoundDrafts,
} from '../round.utils';

type RoundSelectorProps = {
  rounds: number;
  activeRound: number;
  drafts: SetDraft[];
  disabled?: boolean;
  onChange: (round: number) => void;
};

export default function RoundSelector({
  rounds,
  activeRound,
  drafts,
  disabled = false,
  onChange,
}: RoundSelectorProps) {
  return (
    <div className="set-round-selector">
      <span className="set-field-label">
        Раунды
      </span>

      <div
        className="set-round-buttons"
        role="group"
        aria-label="Выбор раунда"
      >
        {Array.from(
          { length: rounds },
          (_, index) => index + 1,
        ).map(round => {
          const count = getRoundDrafts(
            drafts,
            round,
          ).length;

          return (
            <button
              key={round}
              type="button"
              disabled={disabled}
              aria-pressed={
                activeRound === round
              }
              className={
                activeRound === round
                  ? 'set-round-button is-active'
                  : 'set-round-button'
              }
              onClick={() => onChange(round)}
            >
              <strong>Раунд {round}</strong>

              <span>
                Подходов: {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
