
import { NavLink } from 'react-router-dom';

import {
  CalendarDays,
  Dumbbell,
  Library,
  ClipboardList,
  ChartNoAxesCombined,
} from 'lucide-react';

import { ROUTES } from '../../shared/config/routes';

const navigationItems = [
  {
    path: ROUTES.CALENDAR,
    label: 'Календарь',
    icon: CalendarDays,
  },
  {
    path: ROUTES.WORKOUT,
    label: 'Тренировка',
    icon: Dumbbell,
  },
  {
    path: ROUTES.EXERCISES,
    label: 'Упражнения',
    icon: Library,
  },
  {
    path: ROUTES.TEMPLATES,
    label: 'Шаблоны',
    icon: ClipboardList,
  },
  {
    path: ROUTES.PROGRESS,
    label: 'Прогресс',
    icon: ChartNoAxesCombined,
  },
];

interface Props {
  disabled?: boolean;
  onNavigate: (path: string) => void;
}

export default function BottomNavigation({
  disabled = false,
  onNavigate,
}: Props) {
  return (
    <nav
      className="bottom-navigation"
      aria-label="Основная навигация"
    >
      {navigationItems.map((item) => {
        const Icon = item.icon;

        return (
          <NavLink
            key={item.path}
            to={item.path}
            aria-disabled={disabled}
            onClick={event => {
              event.preventDefault();

              if (!disabled) {
                onNavigate(item.path);
              }
            }}
            end={item.path === ROUTES.CALENDAR}
            className={({ isActive }) =>
              `navigation-item${isActive ? ' active' : ''}`
            }
          >
            <Icon size={24} aria-hidden="true" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
