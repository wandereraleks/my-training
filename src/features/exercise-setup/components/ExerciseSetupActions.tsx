
import { useState } from 'react';

import {
  EllipsisVertical,
  Copy,
  Star,
  Archive,
  ArchiveRestore,
} from 'lucide-react';

import type {
  ExerciseSetup,
} from '../../../entities/exercise/setup';

interface ExerciseSetupActionsProps {
  setup: ExerciseSetup;
  disabled?: boolean;

  onCopy: () => void;
  onSetDefault: () => void;
  onArchive: () => void;
  onRestore: () => void;
}

export default function ExerciseSetupActions({
  setup,
  disabled = false,
  onCopy,
  onSetDefault,
  onArchive,
  onRestore,
}: ExerciseSetupActionsProps) {
  const [isOpen, setIsOpen] =
    useState(false);

  function handleAction(
    action: () => void,
  ) {
    setIsOpen(false);
    action();
  }

  return (
    <div className="setup-actions">
      <button
        type="button"
        className="setup-icon-button"
        aria-label="Действия с настройкой"
        aria-expanded={isOpen}
        disabled={disabled}
        onClick={() =>
          setIsOpen((previous) => !previous)
        }
      >
        <EllipsisVertical size={20} />
      </button>

      {isOpen && !disabled && (
        <>
          <button
            type="button"
            className="setup-menu-backdrop"
            aria-label="Закрыть меню"
            tabIndex={-1}
            onClick={() => setIsOpen(false)}
          />

          <div
            className="setup-actions-menu"
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setIsOpen(false);
              }
            }}
          >
            {!setup.isArchived &&
              !setup.isDefault && (
                <button
                  type="button"
                  onClick={() =>
                    handleAction(onSetDefault)
                  }
                >
                  <Star size={18} />

                  <span>
                    Использовать по умолчанию
                  </span>
                </button>
              )}

            <button
              type="button"
              onClick={() =>
                handleAction(onCopy)
              }
            >
              <Copy size={18} />

              <span>
                Копировать настройку
              </span>
            </button>

            {setup.isArchived ? (
              <button
                type="button"
                onClick={() =>
                  handleAction(onRestore)
                }
              >
                <ArchiveRestore size={18} />

                <span>Восстановить</span>
              </button>
            ) : (
              <button
                type="button"
                className="danger"
                onClick={() =>
                  handleAction(onArchive)
                }
              >
                <Archive size={18} />

                <span>Архивировать</span>
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
