
import {
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom';

import { Settings } from 'lucide-react';

import { ROUTES } from '../../shared/config/routes';
import BottomNavigation from './BottomNavigation';

export default function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  const isSettingsOpen =
    location.pathname === ROUTES.SETTINGS;

  function handleSettingsClick(
    event: React.MouseEvent<HTMLAnchorElement>,
  ) {
    event.preventDefault();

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
  }

  return (
    <div className="app-layout">
      <header className="app-header">
        <span className="app-brand">My Training</span>

        <NavLink
          to={ROUTES.SETTINGS}
          className="settings-link"
          aria-label={
            isSettingsOpen
              ? 'Закрыть настройки'
              : 'Открыть настройки'
          }
          aria-expanded={isSettingsOpen}
          onClick={handleSettingsClick}
        >
          <Settings size={24} aria-hidden="true" />
        </NavLink>
      </header>

      <main className="app-content">
        <Outlet />
      </main>

      <BottomNavigation />
    </div>
  );
}
