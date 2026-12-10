
import { BlockType } from '../../entities/workout-template/types';

export const BLOCK_TYPE_LABELS: Record<BlockType, string> = {
  WARMUP: 'Разминка',
  SEQUENTIAL: 'Последовательный блок',
  CIRCUIT: 'Круговой блок',
  SUPERSET: 'Суперсет',
  INTERVAL: 'Интервальный блок',
  CARDIO: 'Кардио',
  STRETCHING: 'Растяжка',
};

export const BLOCK_TYPE_OPTIONS = [
  {
    value: BlockType.WARMUP,
    label: BLOCK_TYPE_LABELS.WARMUP,
    description: 'Подготовительные упражнения',
  },
  {
    value: BlockType.SEQUENTIAL,
    label: BLOCK_TYPE_LABELS.SEQUENTIAL,
    description: 'Все подходы одного упражнения подряд',
  },
  {
    value: BlockType.CIRCUIT,
    label: BLOCK_TYPE_LABELS.CIRCUIT,
    description: 'Последовательность упражнений по раундам',
  },
  {
    value: BlockType.SUPERSET,
    label: BLOCK_TYPE_LABELS.SUPERSET,
    description: 'Два упражнения в связке',
  },
  {
    value: BlockType.INTERVAL,
    label: BLOCK_TYPE_LABELS.INTERVAL,
    description: 'Чередование работы и восстановления',
  },
  {
    value: BlockType.CARDIO,
    label: BLOCK_TYPE_LABELS.CARDIO,
    description: 'Кардионагрузка',
  },
  {
    value: BlockType.STRETCHING,
    label: BLOCK_TYPE_LABELS.STRETCHING,
    description: 'Гибкость и подвижность',
  },
];

export function isRoundBlock(type: BlockType): boolean {
  return (
    type === BlockType.CIRCUIT ||
    type === BlockType.SUPERSET ||
    type === BlockType.INTERVAL
  );
}

export function getDefaultRounds(type: BlockType): number {
  return isRoundBlock(type) ? 3 : 1;
}
