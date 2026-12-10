
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Trash2,
} from 'lucide-react';

type SetCardActionsProps = {
  canMoveUp: boolean;
  canMoveDown: boolean;
  isPair?: boolean;
  disabled?: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDuplicate: () => void;
  onRemove: () => void;
};

export default function SetCardActions({
  canMoveUp,
  canMoveDown,
  isPair = false,
  disabled = false,
  onMoveUp,
  onMoveDown,
  onDuplicate,
  onRemove,
}: SetCardActionsProps) {
  function handleRemove() {
    const message = isPair
      ? 'Удалить подход для обеих сторон?'
      : 'Удалить этот подход?';

    if (window.confirm(message)) {
      onRemove();
    }
  }

  return (
    <div
      className="set-card-actions"
      role="group"
      aria-label="Управление подходом"
    >
      <button
        type="button"
        className="set-action-button"
        disabled={disabled || !canMoveUp}
        aria-label="Переместить вверх"
        title="Переместить вверх"
        onClick={onMoveUp}
      >
        <ArrowUp size={18} />
      </button>

      <button
        type="button"
        className="set-action-button"
        disabled={disabled || !canMoveDown}
        aria-label="Переместить вниз"
        title="Переместить вниз"
        onClick={onMoveDown}
      >
        <ArrowDown size={18} />
      </button>

      <button
        type="button"
        className="set-action-button"
        disabled={disabled}
        aria-label="Дублировать подход"
        title="Дублировать подход"
        onClick={onDuplicate}
      >
        <Copy size={18} />
      </button>

      <button
        type="button"
        className="set-action-button set-action-delete"
        disabled={disabled}
        aria-label="Удалить подход"
        title="Удалить подход"
        onClick={handleRemove}
      >
        <Trash2 size={18} />
      </button>
    </div>
  );
}
