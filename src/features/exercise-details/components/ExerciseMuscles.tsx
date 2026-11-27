
import {
  Accessibility,
  Dumbbell,
} from 'lucide-react';

import {
  MuscleRole,
} from '../../../entities/exercise/types';

import type {
  ExerciseDetailsData,
} from '../types';

interface ExerciseMusclesProps {
  data: ExerciseDetailsData;
}

export default function ExerciseMuscles({
  data,
}: ExerciseMusclesProps) {
  const primary = data.muscles.filter(
    (item) =>
      item.role === MuscleRole.PRIMARY,
  );

  const secondary = data.muscles.filter(
    (item) =>
      item.role === MuscleRole.SECONDARY,
  );

  return (
    <div className="details-sections">
      <section className="details-section">
        <h2>
          <Accessibility size={20} />
          Основные мышцы
        </h2>

        {primary.length > 0 ? (
          <div className="details-muscle-list">
            {primary.map(({ group }) => (
              <div
                key={group.id}
                className="details-muscle-row"
              >
                <span className="muscle-dot primary" />
                {group.name}
              </div>
            ))}
          </div>
        ) : (
          <p className="details-muted">
            Основные мышцы не указаны.
          </p>
        )}
      </section>

      <section className="details-section">
        <h2>
          <Accessibility size={20} />
          Вспомогательные мышцы
        </h2>

        {secondary.length > 0 ? (
          <div className="details-muscle-list">
            {secondary.map(({ group }) => (
              <div
                key={group.id}
                className="details-muscle-row"
              >
                <span className="muscle-dot secondary" />
                {group.name}
              </div>
            ))}
          </div>
        ) : (
          <p className="details-muted">
            Вспомогательные мышцы не указаны.
          </p>
        )}
      </section>

      <section className="details-section">
        <h2>
          <Dumbbell size={20} />
          Оборудование
        </h2>

        {data.equipment.length > 0 ? (
          <div className="details-equipment-list">
            {data.equipment.map((item) => (
              <span
                key={item.id}
                className="details-equipment-chip"
              >
                {item.name}
              </span>
            ))}
          </div>
        ) : (
          <p className="details-muted">
            Оборудование не указано.
          </p>
        )}
      </section>
    </div>
  );
}
