
import {
  BookOpen,
  TriangleAlert,
  NotebookPen,
  Pencil,
} from 'lucide-react';

import type {
  Exercise,
} from '../../../entities/exercise/model';

interface ExerciseTechniqueProps {
  exercise: Exercise;
  onEdit?: () => void;
}

export default function ExerciseTechnique({
  exercise,
  onEdit,
}: ExerciseTechniqueProps) {
  const sections = [
    {
      title: 'Техника выполнения',
      value: exercise.technique,
      icon: <BookOpen size={20} />,
      empty: 'Описание техники пока не добавлено.',
    },
    {
      title: 'Типичные ошибки',
      value: exercise.commonMistakes,
      icon: <TriangleAlert size={20} />,
      empty: 'Типичные ошибки пока не добавлены.',
    },
    {
      title: 'Личные заметки и рекомендации тренера',
      value: exercise.personalNotes,
      icon: <NotebookPen size={20} />,
      empty: 'Пока нет личных заметок.',
    },
  ];

  return (
    <div className="details-sections">
      {sections.map((section) => (
        <section
          key={section.title}
          className="details-section"
        >
          <h2>
            {section.icon}
            {section.title}
          </h2>

          {section.value.trim() ? (
            <p className="details-long-text">
              {section.value}
            </p>
          ) : (
            <>
              <p className="details-muted">
                {section.empty}
              </p>

              {onEdit && (
                <button
                  type="button"
                  className="details-text-button"
                  onClick={onEdit}
                >
                  <Pencil size={16} />
                  Добавить описание
                </button>
              )}
            </>
          )}
        </section>
      ))}
    </div>
  );
}
