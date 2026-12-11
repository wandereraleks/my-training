import {
  useWorkoutFinishLocked,
  beginWorkoutNavigation,
  endWorkoutNavigation,
} from '../../features/workout-actual-sets/workout-finish-lock';

import { useRef, useState } from 'react';

import {
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom';

import { Settings } from 'lucide-react';

import { ROUTES } from '../../shared/config/routes';

import {
  workoutSaveRegistry,
} from '../../features/workout-actual-sets/workout-save-registry';

import BottomNavigation from './BottomNavigation';

export default function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  const navigationRef = useRef(false);
  const finishLocked = useWorkoutFinishLocked();

  const [isNavigating, setIsNavigating] =
    useState(false);

  const [navigationError, setNavigationError] =
    useState('');

  const isSettingsOpen =
    location.pathname === ROUTES.SETTINGS;

  async function navigateSafely(
    action: () => void,
  ): Promise<void> {
    if (
      navigationRef.current ||
      !beginWorkoutNavigation()
    ) {
      return;
    }

    navigationRef.current = true;
    setIsNavigating(true);
    setNavigationError('');

    try {
      await workoutSaveRegistry.flushAll();
      action();
    } catch (error) {
      setNavigationError(
        error instanceof Error
          ? error.message
          : 'Не удалось сохранить тренировку.',
      );
    } finally {
      navigationRef.current = false;
      endWorkoutNavigation();
      setIsNavigating(false);
    }
  }

  function handleSettingsClick(
    event: React.MouseEvent<HTMLAnchorElement>,
  ) {
    event.preventDefault();

    void navigateSafely(() => {
      if (isSettingsOpen) {
        if (location.state?.openedFromApp === true) {
          navigate(-1);
        } else {
          navigate(ROUTES.CALENDAR, {
            replace: true,
          });
        }

        return;
      }

      navigate(ROUTES.SETTINGS, {
        state: {
          openedFromApp: true,
        },
      });
    });
  }

  return (
    <div className="app-layout">
      <header className="app-header">
        <span className="app-brand">
          My Training
        </span>

        <NavLink
          to={ROUTES.SETTINGS}
          className="settings-link"
          aria-label={
            isSettingsOpen
              ? 'Закрыть настройки'
              : 'Открыть настройки'
          }
          aria-expanded={isSettingsOpen}
          aria-disabled={isNavigating || finishLocked}
          onClick={handleSettingsClick}
        >
          <Settings size={24} aria-hidden="true" />
        </NavLink>
      </header>

      {isNavigating && (
        <p className="workout-muted" role="status">
          Сохранение изменений…
        </p>
      )}

      {navigationError && (
        <p className="actual-set-error" role="alert">
          {navigationError}
        </p>
      )}

      <main
        className="app-content"
        inert={isNavigating}
      >
        <Outlet />
      </main>

      <BottomNavigation
        disabled={isNavigating || finishLocked}
        onNavigate={path => {
          void navigateSafely(() => navigate(path));
        }}
      />
    </div>
  );
}
