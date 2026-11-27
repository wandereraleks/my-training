
import { NavLink, Outlet } from 'react-router-dom';
import { Settings } from 'lucide-react';

import { ROUTES } from '../../shared/config/routes';
import BottomNavigation from './BottomNavigation';

export default function AppLayout() {
  return (
    <div className="app-layout">
      <header className="app-header">
        <span className="app-brand">My Training</span>

        <NavLink
          to={ROUTES.SETTINGS}
          className="settings-link"
          aria-label="Настройки"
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
