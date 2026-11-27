
import { useState } from 'react';

import {
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

import type {
  UUID,
} from '../../../entities/base';

import type {
  MuscleGroup,
} from '../../../entities/exercise/model';

import {
  MuscleRole,
} from '../../../entities/exercise/types';

import type {
  MuscleAssignment,
} from '../../../db/repositories/exercise-relations.repository';

interface MuscleSelectorProps {
  groups: MuscleGroup[];
  value: MuscleAssignment[];
  onChange: (
    value: MuscleAssignment[],
  ) => void;
}

type SelectionRole = MuscleRole | 'NONE';

const ROLE_OPTIONS: {
  value: SelectionRole;
  label: string;
}[] = [
  {
    value: MuscleRole.PRIMARY,
    label: 'Основная',
  },
  {
    value: MuscleRole.SECONDARY,
    label: 'Вспомог.',
  },
  {
    value: 'NONE',
    label: 'Нет',
  },
];

export default function MuscleSelector({
  groups,
  value,
  onChange,
}: MuscleSelectorProps) {
  const [expandedGroups, setExpandedGroups] =
    useState<UUID[]>([]);

  function toggleGroup(groupId: UUID) {
    setExpandedGroups((previous) =>
      previous.includes(groupId)
        ? previous.filter(
            (id) => id !== groupId,
          )
        : [...previous, groupId],
    );
  }

  function setRole(
    muscleGroupId: UUID,
    role: SelectionRole,
  ) {
    const updated = value.filter(
      (item) =>
        item.muscleGroupId !== muscleGroupId,
    );

    if (role !== 'NONE') {
      updated.push({
        muscleGroupId,
        role,
      });
    }

    onChange(updated);
  }

  function renderMuscle(group: MuscleGroup) {
    const selectedRole =
      value.find(
        (item) =>
          item.muscleGroupId === group.id,
      )?.role ?? 'NONE';

    return (
      <div
        key={group.id}
        className="muscle-selector-row"
      >
        <span>{group.name}</span>

        <div
          className="muscle-role-options"
          role="group"
          aria-label={group.name}
        >
          {ROLE_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={
                selectedRole === option.value
              }
              className={
                'muscle-role-button' +
                (
                  selectedRole === option.value
                    ? ' selected'
                    : ''
                )
              }
              onClick={() =>
                setRole(group.id, option.value)
              }
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const roots = groups
    .filter((group) => group.parentId === null)
    .sort((a, b) =>
      a.name.localeCompare(b.name, 'ru'),
    );

  return (
    <div className="muscle-selector">
      <p className="form-hint">
        Выбери основные и вспомогательные
        мышцы упражнения.
      </p>

      {roots.map((parent) => {
        const children = groups
          .filter(
            (group) =>
              group.parentId === parent.id,
          )
          .sort((a, b) =>
            a.name.localeCompare(b.name, 'ru'),
          );

        const isExpanded =
          expandedGroups.includes(parent.id);

        const selectedCount = value.filter(
          (item) =>
            item.muscleGroupId === parent.id ||
            children.some(
              (child) =>
                child.id === item.muscleGroupId,
            ),
        ).length;

        return (
          <div
            key={parent.id}
            className="muscle-group-card"
          >
            <button
              type="button"
              className="muscle-group-header"
              aria-expanded={isExpanded}
              onClick={() =>
                toggleGroup(parent.id)
              }
            >
              <span>{parent.name}</span>

              {selectedCount > 0 && (
                <small>
                  {selectedCount}
                </small>
              )}

              {isExpanded
                ? <ChevronUp size={18} />
                : <ChevronDown size={18} />
              }
            </button>

            {isExpanded && (
              <div className="muscle-group-content">
                {renderMuscle(parent)}

                {children.map(renderMuscle)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
