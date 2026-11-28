
import {
  useLocation,
  useNavigate,
} from 'react-router-dom';

export function useTemplateNavigation() {
  const navigate = useNavigate();
  const { search } = useLocation();

  function goToList() {
    navigate(
      {
        pathname: '/templates',
        search,
      },
      { replace: true },
    );
  }

  function goToEdit(templateId: string) {
    navigate({
      pathname:
        `/templates/${encodeURIComponent(templateId)}/edit`,
      search,
    });
  }

  return {
    goToList,
    goToEdit,
  };
}
