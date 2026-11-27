
import {
  useState,
} from 'react';

import {
  Repeat2,
} from 'lucide-react';

import ExerciseSetupSection from
  '../../exercise-setup/components/ExerciseSetupSection';

import type {
  ExerciseDetailsData,
  ExerciseDetailsTab,
} from '../types';

import ExerciseSummary from
  './ExerciseSummary';

import ExerciseTechnique from
  './ExerciseTechnique';

import ExerciseMuscles from
  './ExerciseMuscles';

import ExercisePhotoSection from
  '../../exercise-photos/ExercisePhotoSection';

import ExerciseVideoSection from
  '../../exercise-videos/ExerciseVideoSection';

import '../exercise-details.css';

interface ExerciseDetailsProps {
  data: ExerciseDetailsData;
  onEdit?: () => void;
}

const TABS: {
  value: ExerciseDetailsTab;
  label: string;
}[] = [
  {
    value: 'TECHNIQUE',
    label: 'Техника',
  },
  {
    value: 'MUSCLES',
    label: 'Мышцы',
  },
  {
    value: 'SETUP',
    label: 'Настройки',
  },
  {
    value: 'ALTERNATIVES',
    label: 'Альтернативы',
  },
];

export default function ExerciseDetails({
  data,
  onEdit,
}: ExerciseDetailsProps) {
  const [activeTab, setActiveTab] =
    useState<ExerciseDetailsTab>(
      'TECHNIQUE',
    );

  return (
    <div className="exercise-details">
      <ExerciseSummary data={data} />

      <ExercisePhotoSection
        key={`photos-${data.exercise.id}`}
        exerciseId={data.exercise.id}
        exerciseName={data.exercise.name}
      />

      <ExerciseVideoSection
        key={`videos-${data.exercise.id}`}
        exerciseId={data.exercise.id}
        exerciseName={data.exercise.name}
      />

      <div
        className="exercise-details-tabs"
        role="group"
        aria-label="Разделы упражнения"
      >
        {TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            aria-pressed={
              activeTab === tab.value
            }
            className={
              'exercise-details-tab' +
              (
                activeTab === tab.value
                  ? ' active'
                  : ''
              )
            }
            onClick={() =>
              setActiveTab(tab.value)
            }
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'TECHNIQUE' && (
        <ExerciseTechnique
          exercise={data.exercise}
          onEdit={onEdit}
        />
      )}

      {activeTab === 'MUSCLES' && (
        <ExerciseMuscles data={data} />
      )}

      {activeTab === 'SETUP' && (
        <ExerciseSetupSection
          key={data.exercise.id}
          exerciseId={data.exercise.id}
        />
      )}

      {activeTab === 'ALTERNATIVES' && (
        <div className="details-empty-state">
          <Repeat2 size={36} />

          <h2>Альтернативные упражнения</h2>

          <p>
            Этот раздел пока находится
            в разработке.
          </p>
        </div>
      )}
    </div>
  );
}
