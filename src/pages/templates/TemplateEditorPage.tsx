import { useTemplateNavigation } from './hooks/useTemplateNavigation';

import { useEffect, useState } from 'react';

import {
  useParams,
} from 'react-router-dom';

import {
  AlertCircle,
  LoaderCircle,
} from 'lucide-react';

import { useUser } from '../../app/providers/useUser';

import type {
  WorkoutTemplateDetails,
} from '../../entities/workout-template/read-models';

import type {
  WorkoutTemplateInput,
} from '../../entities/workout-template/inputs';

import {
  templateService,
} from '../../features/template-management/template.service';

import TemplateForm from
  '../../features/template-management/components/TemplateForm';

import './templates.css';
import './template-editor.css';

type LoadState =
  | { status: 'LOADING' }
  | {
      status: 'READY';
      details?: WorkoutTemplateDetails;
    }
  | {
      status: 'ERROR';
      message: string;
    };

export default function TemplateEditorPage() {
  const { currentUser } = useUser();
  const { templateId } = useParams<{ templateId: string }>();
  const { goToList } = useTemplateNavigation();

  const [state, setState] = useState<LoadState>({
    status: 'LOADING',
  });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!templateId) {
        if (!cancelled) {
          setState({ status: 'READY' });
        }

        return;
      }

      try {
        const details = await templateService.getDetails(
          currentUser.id,
          templateId,
        );

        if (!cancelled) {
          setState({
            status: 'READY',
            details,
          });
        }
      } catch (error) {
        if (!cancelled) {
          setState({
            status: 'ERROR',
            message:
              error instanceof Error
                ? error.message
                : 'Не удалось загрузить шаблон',
          });
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [currentUser.id, templateId]);

  function goBack() {
    goToList();
  }

  async function handleSave(
    input: WorkoutTemplateInput,
    changeReason: string,
  ) {
    if (state.status !== 'READY') return;

    if (templateId) {
      const details = state.details;

      if (!details) {
        throw new Error('Исходная версия не найдена');
      }

      await templateService.update(
        currentUser.id,
        templateId,
        details.version.id,
        input,
        changeReason,
      );
    } else {
      await templateService.create(
        currentUser.id,
        input,
      );
    }

    goBack();
  }

  if (state.status === 'LOADING') {
    return (
      <div className="template-empty-state" role="status">
        <LoaderCircle
          size={32}
          className="template-spinner"
        />
        <p>Загрузка шаблона...</p>
      </div>
    );
  }

  if (
    state.status === 'ERROR' ||
    state.details?.template.isArchived
  ) {
    return (
      <div className="template-empty-state" role="alert">
        <AlertCircle size={32} />

        <strong>
          {state.status === 'ERROR'
            ? 'Не удалось открыть шаблон'
            : 'Шаблон находится в архиве'}
        </strong>

        <p>
          {state.status === 'ERROR'
            ? state.message
            : 'Перед редактированием восстановите шаблон.'}
        </p>

        <button
          type="button"
          className="template-secondary-button"
          onClick={goBack}
        >
          К шаблонам
        </button>
      </div>
    );
  }

  return (
    <TemplateForm
      key={`${currentUser.id}:${templateId ?? 'new'}`}
      initialDetails={state.details}
      onSave={handleSave}
      onCancel={goBack}
    />
  );
}
