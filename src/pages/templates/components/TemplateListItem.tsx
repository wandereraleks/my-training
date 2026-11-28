
import {
  ClipboardList,
  Footprints,
  ChevronRight,
} from 'lucide-react';

import { WorkoutType } from '../../../entities/workout-types';

import type {
  WorkoutTemplateListItem,
} from '../../../entities/workout-template/read-models';

import { WORKOUT_TYPE_LABELS } from '../types';

interface Props {
  item: WorkoutTemplateListItem;
  onClick: () => void;
}

export default function TemplateListItem({
  item,
  onClick,
}: Props) {
  const {
    template,
    currentVersion,
    blockCount,
    exerciseCount,
    setCount,
  } = item;

  const Icon =
    currentVersion.workoutType === WorkoutType.CARDIO
      ? Footprints
      : ClipboardList;

  return (
    <button
      type="button"
      className="template-list-item"
      onClick={onClick}
    >
      <span className="template-item-icon">
        <Icon size={24} />
      </span>

      <span className="template-item-content">
        <span className="template-item-name">
          {currentVersion.name}
        </span>

        <span className="template-item-meta">
          {WORKOUT_TYPE_LABELS[currentVersion.workoutType]}
          {' · '}
          Версия {currentVersion.versionNumber}
        </span>

        <span className="template-item-meta">
          {blockCount} бл. · {exerciseCount} упр. · {setCount} подх.
        </span>

        {template.isArchived && (
          <span className="template-archive-badge">
            В архиве
          </span>
        )}
      </span>

      <ChevronRight
        size={20}
        className="template-item-chevron"
      />
    </button>
  );
}
