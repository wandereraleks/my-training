
import { Plus, X } from 'lucide-react';

import type {
  BlockType,
} from '../../../entities/workout-template/types';

import { BLOCK_TYPE_OPTIONS } from '../block.config';

interface Props {
  onSelect: (type: BlockType) => void;
  onCancel: () => void;
}

export default function BlockTypePicker({
  onSelect,
  onCancel,
}: Props) {
  return (
    <div className="block-type-picker">
      <div className="template-section-heading">
        <strong>Выбери тип блока</strong>

        <button
          type="button"
          className="template-icon-button"
          aria-label="Закрыть выбор типа"
          onClick={onCancel}
        >
          <X size={20} />
        </button>
      </div>

      {BLOCK_TYPE_OPTIONS.map(option => (
        <button
          key={option.value}
          type="button"
          className="block-type-option"
          onClick={() => onSelect(option.value)}
        >
          <span className="block-type-option-content">
            <strong>{option.label}</strong>
            <small>{option.description}</small>
          </span>

          <Plus size={20} />
        </button>
      ))}
    </div>
  );
}
