import { Plus } from 'lucide-react';

interface Props {
  disabled?: boolean;
  onClick: () => void;
}

export default function AddExerciseButton({
  disabled = false,
  onClick,
}: Props) {
  return (
    <button
      type="button"
      className="workout-add-exercise-button"
      disabled={disabled}
      onClick={onClick}
    >
      <Plus size={20} />
      Добавить упражнение
    </button>
  );
}
