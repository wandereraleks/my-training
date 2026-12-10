import { useRef, useState } from 'react';
import { Plus } from 'lucide-react';

import type {
  ActualSet,
  WorkoutExercise,
  WorkoutBlock,
} from '../../../entities/workout/model';

import type {
  AddActualSetInput,
} from '../../../entities/workout/inputs';

import {
  BlockType,
  ExerciseSide,
  SetType,
  IntervalPhase,
} from '../../../entities/workout-template/types';

import {
  isRoundBlock,
} from '../../template-blocks/block.config';

interface Props {
  exercise: WorkoutExercise;
  block: WorkoutBlock;
  actualSets: ActualSet[];
  roundNumber?: number;
  disabled?: boolean;
  onAdd: (
    input: AddActualSetInput,
  ) => Promise<void>;
}

export default function AddActualSetButton({
  exercise,
  block,
  actualSets,
  roundNumber,
  disabled = false,
  onAdd,
}: Props) {
  const lastSet = [...actualSets]
    .filter(set => set.status !== 'SKIPPED')
    .sort((a, b) => b.setNumber - a.setNumber)[0];

  const isUnilateral =
    exercise.exerciseSnapshot.isUnilateral;

  const hasRounds = isRoundBlock(block.blockType);

  const isInterval =
    block.blockType === BlockType.INTERVAL;

  const needsConfiguration =
    isUnilateral || hasRounds || isInterval;

  const [isOpen, setIsOpen] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState('');

  const addingRef = useRef(false);

  const [side, setSide] = useState<ExerciseSide>(
    lastSet?.side === ExerciseSide.RIGHT
      ? ExerciseSide.RIGHT
      : ExerciseSide.LEFT,
  );

  const [round, setRound] = useState(
    roundNumber ?? lastSet?.roundNumber ?? 1,
  );

  const [setType, setSetType] = useState<SetType>(
    lastSet?.setType ??
      (block.blockType === BlockType.WARMUP
        ? SetType.WARMUP
        : SetType.WORKING),
  );

  const [phase, setPhase] = useState<IntervalPhase>(
    lastSet?.intervalPhase ?? IntervalPhase.WORK,
  );

  async function add() {
    if (disabled || addingRef.current) {
      return;
    }

    addingRef.current = true;
    setIsAdding(true);
    setError('');

    try {
      await onAdd({
        workoutExerciseId: exercise.id,
        roundNumber: hasRounds
          ? roundNumber ?? round
          : null,
        pairNumber: null,
        setType,
        side: isUnilateral
          ? side
          : ExerciseSide.BOTH,
        intervalPhase: isInterval ? phase : null,
      });

      setIsOpen(false);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Не удалось добавить подход.',
      );
    } finally {
      addingRef.current = false;
      setIsAdding(false);
    }
  }

  function openOrAdd() {
    setError('');

    if (needsConfiguration) {
      setIsOpen(true);
    } else {
      void add();
    }
  }

  const isDisabled = disabled || isAdding;

  if (!isOpen) {
    return (
      <div className="actual-set-add-container">
        <button
          type="button"
          className="actual-set-add"
          disabled={isDisabled}
          onClick={openOrAdd}
        >
          <Plus size={20} />
          Добавить подход
        </button>

        {error && (
          <span className="actual-set-error" role="alert">
            {error}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="actual-set-add-form">
      <strong>Дополнительный подход</strong>

      {isUnilateral && (
        <label>
          Сторона

          <select
            value={side}
            disabled={isDisabled}
            onChange={event =>
              setSide(
                event.target.value as ExerciseSide,
              )
            }
          >
            <option value={ExerciseSide.LEFT}>
              Левая
            </option>

            <option value={ExerciseSide.RIGHT}>
              Правая
            </option>
          </select>
        </label>
      )}

      {hasRounds && roundNumber !== undefined && (
        <span className="actual-set-meta">
          Раунд {roundNumber}
        </span>
      )}

      {hasRounds && roundNumber === undefined && (
        <label>
          Раунд

          <select
            value={round}
            disabled={isDisabled}
            onChange={event =>
              setRound(Number(event.target.value))
            }
          >
            {Array.from(
              { length: block.rounds },
              (_, index) => index + 1,
            ).map(value => (
              <option key={value} value={value}>
                Раунд {value}
              </option>
            ))}
          </select>
        </label>
      )}

      <label>
        Тип подхода

        <select
          value={setType}
          disabled={isDisabled}
          onChange={event =>
            setSetType(event.target.value as SetType)
          }
        >
          <option value={SetType.WORKING}>
            Рабочий
          </option>

          <option value={SetType.WARMUP}>
            Разминочный
          </option>
        </select>
      </label>

      {isInterval && (
        <label>
          Фаза интервала

          <select
            value={phase}
            disabled={isDisabled}
            onChange={event =>
              setPhase(
                event.target.value as IntervalPhase,
              )
            }
          >
            <option value={IntervalPhase.WORK}>
              Работа
            </option>

            <option value={IntervalPhase.RECOVERY}>
              Восстановление
            </option>
          </select>
        </label>
      )}

      {error && (
        <span className="actual-set-error" role="alert">
          {error}
        </span>
      )}

      <button
        type="button"
        className="actual-set-add"
        disabled={isDisabled}
        onClick={() => void add()}
      >
        <Plus size={20} />
        {isAdding ? 'Добавление…' : 'Добавить'}
      </button>

      <button
        type="button"
        className="actual-set-skip"
        disabled={isDisabled}
        onClick={() => {
          setIsOpen(false);
          setError('');
        }}
      >
        Отмена
      </button>
    </div>
  );
}
