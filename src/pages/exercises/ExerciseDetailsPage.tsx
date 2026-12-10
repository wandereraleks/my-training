
import {
  useNavigate,
  useLocation,
  useParams,
} from 'react-router-dom';

import { useLiveQuery } from 'dexie-react-hooks';

import {
  ArrowLeft,
  Pencil,
} from 'lucide-react';

import {
  useUser,
} from '../../app/providers/useUser';

import {
  ROUTES,
  getExerciseEditRoute,
} from '../../shared/config/routes';

import {
  exerciseDetailsService,
} from '../../features/exercise-details/exercise-details.service';

import ExerciseDetails
  from '../../features/exercise-details/components/ExerciseDetails';

import './exercises.css';

export default function ExerciseDetailsPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const { exerciseId } = useParams<{
    exerciseId: string;
  }>();

  const { currentUser } = useUser();

  const result = useLiveQuery(
    async () => {
      try {
        if (!exerciseId) {
          throw new Error(
            'Не указан идентификатор упражнения',
          );
        }

        const data =
          await exerciseDetailsService.getDetails(
            currentUser.id,
            exerciseId,
          );

        return {
          data,
          error: null,
        };
      } catch (error) {
        console.error(
          'Failed to load exercise details',
          error,
        );

        return {
          data: null,
          error:
            error instanceof Error
              ? error.message
              : 'Не удалось загрузить упражнение',
        };
      }
    },
    [currentUser.id, exerciseId],
  );

  function goBack() {
    const returnToWorkout =
      location.state?.returnToWorkout;

    if (
      typeof returnToWorkout === 'string' &&
      (
        returnToWorkout === ROUTES.WORKOUT ||
        returnToWorkout.startsWith(
          `${ROUTES.WORKOUT}/`,
        )
      )
    ) {
      navigate(returnToWorkout, { replace: true });
      return;
    }

    navigate(ROUTES.EXERCISES);
  }

  function handleEdit() {
    if (exerciseId) {
      navigate(
        getExerciseEditRoute(exerciseId),
        {
          state: {
            returnToDetails: true,
          },
        },
      );
    }
  }

  if (!result) {
    return (
      <p className="exercise-status">
        Загрузка упражнения...
      </p>
    );
  }

  if (result.error || !result.data) {
    return (
      <section className="exercises-page">
        <p role="alert">
          {result.error ??
            'Упражнение не найдено'}
        </p>

        <button
          type="button"
          className="exercise-secondary-button"
          onClick={goBack}
        >
          Вернуться в библиотеку
        </button>
      </section>
    );
  }

  return (
    <section className="exercises-page">
      <div className="details-page-header">
        <button
          type="button"
          className="exercise-back-button"
          onClick={goBack}
        >
          <ArrowLeft size={20} />
          К библиотеке
        </button>

        <button
          type="button"
          className="details-edit-button"
          aria-label="Редактировать упражнение"
          onClick={handleEdit}
        >
          <Pencil size={20} />
        </button>
      </div>

      <ExerciseDetails
        key={exerciseId}
        data={result.data}
        onEdit={handleEdit}
      />
    </section>
  );
}
