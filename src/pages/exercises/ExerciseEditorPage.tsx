
import { useLiveQuery } from 'dexie-react-hooks';

import {
  useNavigate,
  useParams,
  useLocation,
} from 'react-router-dom';

import { ArrowLeft } from 'lucide-react';

import {
  useUser,
} from '../../app/providers/useUser';

import {
  ROUTES,
  getExerciseDetailsRoute,
} from '../../shared/config/routes';

import {
  muscleGroupRepository,
} from '../../db/repositories/muscle-group.repository';

import {
  equipmentRepository,
} from '../../db/repositories/equipment.repository';

import {
  exerciseService,
} from '../../features/exercise-management/exercise.service';

import type {
  SaveExerciseInput,
} from '../../features/exercise-management/types';

import ExerciseForm
  from '../../features/exercise-management/components/ExerciseForm';

import './exercises.css';

export default function ExerciseEditorPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const { exerciseId } = useParams<{
    exerciseId: string;
  }>();
  const returnToDetails =
  location.state?.returnToDetails === true &&
  Boolean(exerciseId);
  const { currentUser } = useUser();
  const userId = currentUser.id;

  const data = useLiveQuery(
    async () => {
      try {
        const [
          muscleGroups,
          equipment,
          initialData,
        ] = await Promise.all([
          muscleGroupRepository.getAll(userId),

          equipmentRepository.getAll(userId),

          exerciseId
            ? exerciseService.getEditorData(
                userId,
                exerciseId,
              )
            : Promise.resolve(undefined),
        ]);

        return {
          muscleGroups,
          equipment,
          initialData,
          error: null,
        };
      } catch (error) {
        console.error(
          'Failed to load exercise editor',
          error,
        );

        return {
          muscleGroups: [],
          equipment: [],
          initialData: undefined,
          error:
            error instanceof Error
              ? error.message
              : 'Не удалось загрузить данные',
        };
      }
    },
    [userId, exerciseId],
  );

  function goToLibrary() {
    navigate(ROUTES.EXERCISES, {
      replace: true,
    });
  }
function goBack() {
  if (returnToDetails && exerciseId) {
    navigate(
      getExerciseDetailsRoute(exerciseId),
      { replace: true },
    );

    return;
  }

  goToLibrary();
}
  function handleCancel() {
    if (
      window.confirm(
        'Выйти из редактора? Несохранённые изменения будут потеряны.',
      )
    ) {
      goBack();
    }
  }

  async function handleSave(
    input: SaveExerciseInput,
  ): Promise<void> {
    if (exerciseId) {
      await exerciseService.update(
        userId,
        exerciseId,
        input,
      );
    } else {
      await exerciseService.create(
        userId,
        input,
      );
    }

    goBack();
  }

  async function handleArchive(): Promise<void> {
    if (!exerciseId) {
      return;
    }

    await exerciseService.archive(
      userId,
      exerciseId,
    );

    goToLibrary();
  }

  async function handleRestore(): Promise<void> {
    if (!exerciseId) {
      return;
    }

    await exerciseService.restore(
      userId,
      exerciseId,
    );

    goToLibrary();
  }

  if (!data) {
    return (
      <p className="exercise-status">
        Загрузка редактора...
      </p>
    );
  }

  if (data.error) {
    return (
      <div className="exercises-page">
        <p role="alert">
          {data.error}
        </p>

        <button
          type="button"
          className="exercise-secondary-button"
          onClick={goToLibrary}
        >
          Вернуться в библиотеку
        </button>
      </div>
    );
  }

  return (
    <section className="exercises-page">
      <button
        type="button"
        className="exercise-back-button"
        onClick={handleCancel}
      >
        <ArrowLeft size={20} />
        {returnToDetails
          ? 'К упражнению'
          : 'К библиотеке'}
      </button>

      <ExerciseForm
        key={`${userId}:${exerciseId ?? 'new'}`}
        initialData={data.initialData}
        muscleGroups={data.muscleGroups}
        equipment={data.equipment}
        onSave={handleSave}
        onCancel={handleCancel}
        onArchive={
          exerciseId
            ? handleArchive
            : undefined
        }
        onRestore={
          exerciseId
            ? handleRestore
            : undefined
        }
      />
    </section>
  );
}
