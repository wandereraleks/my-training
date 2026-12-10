
import { Minus, Plus, Check } from 'lucide-react';

import type {
  TemplateBlockInput,
} from '../../../entities/workout-template/inputs';

import type {
  BlockType,
} from '../../../entities/workout-template/types';

import {
  BLOCK_TYPE_OPTIONS,
  isRoundBlock,
} from '../block.config';

import {
  changeBlockType,
  changeBlockRounds,
  countRemovedRoundSets,
} from '../block.utils';

import RestInput from './RestInput';

interface Props {
  block: TemplateBlockInput;
  onChange: (block: TemplateBlockInput) => void;
  onClose: () => void;
}

export default function BlockSettings({
  block,
  onChange,
  onClose,
}: Props) {
  const supportsRounds = isRoundBlock(block.blockType);

  const isStandaloneStretching =
    block.blockType === 'STRETCHING' &&
    block.exercises.length === 0;

  function updateRounds(nextRounds: number) {
    if (
      !Number.isSafeInteger(nextRounds) ||
      nextRounds < 1
    ) {
      return;
    }

    const removedSets = countRemovedRoundSets(
      block,
      nextRounds,
    );

    if (
      removedSets > 0 &&
      !window.confirm(
        `Будет удалено подходов: ${removedSets}. Продолжить?`,
      )
    ) {
      return;
    }

    onChange(changeBlockRounds(block, nextRounds));
  }

  return (
    <div className="block-settings">
      <label className="template-editor-field">
        <span>Название блока</span>

        <input
          type="text"
          value={block.name}
          placeholder="Название по умолчанию"
          onChange={event =>
            onChange({
              ...block,
              name: event.target.value,
            })
          }
        />
      </label>

      <label className="template-editor-field">
        <span>Тип блока</span>

        <select
          value={block.blockType}
          disabled={block.exercises.length > 0}
          onChange={event =>
            onChange(
              changeBlockType(
                block,
                event.target.value as BlockType,
              ),
            )
          }
        >
          {BLOCK_TYPE_OPTIONS.map(option => (
            <option
              key={option.value}
              value={option.value}
            >
              {option.label}
            </option>
          ))}
        </select>

        {block.exercises.length > 0 && (
          <small className="template-editor-hint">
            Тип заполненного блока изменить нельзя.
          </small>
        )}
      </label>

      {supportsRounds && (
        <div className="block-rounds-field">
          <span>Количество раундов</span>

          <div className="block-rounds-controls">
            <button
              type="button"
              className="template-icon-button"
              aria-label="Уменьшить количество раундов"
              disabled={block.rounds <= 1}
              onClick={() =>
                updateRounds(block.rounds - 1)
              }
            >
              <Minus size={20} />
            </button>

            <strong>{block.rounds}</strong>

            <button
              type="button"
              className="template-icon-button"
              aria-label="Увеличить количество раундов"
              onClick={() =>
                updateRounds(block.rounds + 1)
              }
            >
              <Plus size={20} />
            </button>
          </div>
        </div>
      )}

      {!isStandaloneStretching && (
        <>
          <RestInput
            label="Отдых между упражнениями, сек."
            value={block.restBetweenExercisesSec}
            onChange={value =>
              onChange({
                ...block,
                restBetweenExercisesSec: value,
              })
            }
          />

          {supportsRounds && (
            <RestInput
              label="Отдых между раундами, сек."
              value={block.restBetweenRoundsSec}
              onChange={value =>
                onChange({
                  ...block,
                  restBetweenRoundsSec: value,
                })
              }
            />
          )}

          <RestInput
            label="Отдых после блока, сек."
            value={block.restAfterBlockSec}
            onChange={value =>
              onChange({
                ...block,
                restAfterBlockSec: value,
              })
            }
          />
        </>
      )}

      <button
        type="button"
        className="template-primary-button"
        onClick={onClose}
      >
        <Check size={18} />
        Готово
      </button>
    </div>
  );
}
