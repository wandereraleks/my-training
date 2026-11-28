
import {
  Routes,
  Route,
  Navigate,
  useLocation,
} from 'react-router-dom';

import TemplatesPage from './TemplatesPage';
import TemplateEditorPage from './TemplateEditorPage';
import TemplateDetailsPage from './TemplateDetailsPage';

export default function TemplatesRouter() {
  const location = useLocation();

  return (
    <Routes>
      <Route index element={<TemplatesPage />} />

      <Route
        path="new"
        element={
          <TemplateEditorPage key={location.pathname} />
        }
      />

      <Route
        path=":templateId"
        element={
          <TemplateDetailsPage key={location.pathname} />
        }
      />

      <Route
        path=":templateId/edit"
        element={
          <TemplateEditorPage key={location.pathname} />
        }
      />

      <Route
        path="*"
        element={<Navigate to="/templates" replace />}
      />
    </Routes>
  );
}
