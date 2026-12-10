
import {
  HashRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom';

import AppLayout from './layout/AppLayout';
import { ROUTES } from '../shared/config/routes';

import CalendarPage from '../pages/calendar/CalendarPage';
import WorkoutPage from '../pages/workout/WorkoutPage';
import ExercisesPage from '../pages/exercises/ExercisesPage';
import TemplatesRouter from '../pages/templates/TemplatesRouter';
import ProgressPage from '../pages/progress/ProgressPage';
import SettingsPage from '../pages/settings/SettingsPage';
import ExerciseEditorPage from '../pages/exercises/ExerciseEditorPage';
import ExerciseDetailsPage from '../pages/exercises/ExerciseDetailsPage';

export default function AppRouter() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route
            path={ROUTES.CALENDAR}
            element={<CalendarPage />}
          />
          <Route
            path={ROUTES.WORKOUT}
            element={<WorkoutPage />}
          />
          <Route
            path={`${ROUTES.WORKOUT}/:workoutId`}
            element={<WorkoutPage />}
          />
          <Route
            path={ROUTES.EXERCISES}
            element={<ExercisesPage />}
          />
          <Route
            path={ROUTES.EXERCISE_CREATE}
            element={<ExerciseEditorPage />}
          />
          <Route
            path={ROUTES.EXERCISE_EDIT}
            element={<ExerciseEditorPage />}
          />
          <Route
            path={ROUTES.EXERCISE_DETAILS}
            element={<ExerciseDetailsPage />}
          />
          <Route
            path={`${ROUTES.TEMPLATES}/*`}
            element={<TemplatesRouter />}
          />
          <Route
            path={ROUTES.PROGRESS}
            element={<ProgressPage />}
          />
          <Route
            path={ROUTES.SETTINGS}
            element={<SettingsPage />}
          />
          <Route
            path="*"
            element={<Navigate to={ROUTES.CALENDAR} replace />}
          />
        </Route>
      </Routes>
    </HashRouter>
  );
}
