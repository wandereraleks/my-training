import { WorkoutStatus } from '../../../entities/workout-types';

import {
  WORKOUT_STATUS_COLORS,
  WORKOUT_STATUS_LABELS,
} from '../calendar.config';

const statuses = [
  WorkoutStatus.COMPLETED,
  WorkoutStatus.PARTIAL,
  WorkoutStatus.IN_PROGRESS,
  WorkoutStatus.PLANNED,
];

export function CalendarLegend() {
  return (
    <div className="calendar-legend">
      {statuses.map(status => (
        <div
          key={status}
          className="calendar-legend-item"
        >
          <span
            className="calendar-status-dot"
            style={{
              backgroundColor:
                WORKOUT_STATUS_COLORS[status],
            }}
          />
          {WORKOUT_STATUS_LABELS[status]}
        </div>
      ))}
    </div>
  );
}
