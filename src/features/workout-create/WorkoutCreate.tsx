import { useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';

import {
  ArrowLeft,
  Search,
  CheckCircle2,
  Circle,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react';

import type { UUID } from '../../entities/base';

import {
  WorkoutType,
} from '../../entities/workout-types';

import {
  workoutTemplateRepository,
} from '../../db/repositories/workout-template.repository';

import {
  workoutRepository,
} from '../../db/repositories/workout.repository';

import {
  formatCalendarDay,
} from '../../pages/calendar/calendar.utils';

import './workout-create.css';

interface Props {
  userId: UUID;
  date: string;
  onCreated: () => void;
  onCancel: () => void;
}

const TYPE_LABELS: Record<WorkoutType, string> = {
  FULL_BODY: 'Full Body',
  UPPER_BODY: 'Верх тела',
  LOWER_BODY: 'Низ тела',
  CARDIO: 'Кардио',
};

const FILTERS = [
  { value: 'ALL', label: 'Все' },
  { value: WorkoutType.FULL_BODY, label: 'Full Body' },
  { value: WorkoutType.UPPER_BODY, label: 'Верх' },
  { value: WorkoutType.LOWER_BODY, label: 'Низ' },
  { value: WorkoutType.CARDIO, label: 'Кардио' },
] as const;

type TypeFilter =
  (typeof FILTERS)[number]['value'];

function normalize(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase('ru')
    .replaceAll('ё', 'е');
}

export function WorkoutCreate({
  userId,
  date,
  onCreated,
  onCancel,
}: Props) {
  const [search, setSearch] = useState('');
  const [type, setType] =
    useState<TypeFilter>('ALL');

  const [selectedVersionId, setSelectedVersionId] =
    useState<UUID | null>(null);

  const [isSaving, setIsSaving] = useState(false);

  const [saveError, setSaveError] =
    useState<string | null>(null);

  const savingRef = useRef(false);

  const library = useLiveQuery(
    async () => {
      try {
        return {
          items:
            await workoutTemplateRepository.getAll(
              userId,
            ),
          error: null,
        };
      } catch (error) {
        return {
          items: [],
          error: error instanceof Error
            ? error.message
            : 'Не удалось загрузить шаблоны.',
        };
      }
    },
    [userId],
  );

  const templates = library?.items ?? [];

  const query = normalize(search);

  const filtered = templates
    .filter(item => !item.template.isArchived)
    .filter(item =>
      type === 'ALL' ||
      item.currentVersion.workoutType === type
    )
    .filter(item =>
      normalize(item.currentVersion.name)
        .includes(query)
    )
    .sort((a, b) =>
      a.currentVersion.name.localeCompare(
        b.currentVersion.name,
        'ru',
      )
    );

  const selected = filtered.find(
    item =>
      item.currentVersion.id === selectedVersionId,
  );

  const readiness = useLiveQuery(
    async () => {
      if (!selectedVersionId) {
        return null;
      }

      try {
        return {
          versionId: selectedVersionId,
          result:
            await workoutRepository.checkTemplateReadiness(
              userId,
              selectedVersionId,
            ),
          error: null,
        };
      } catch (error) {
        return {
          versionId: selectedVersionId,
          result: null,
          error: error instanceof Error
            ? error.message
            : 'Не удалось проверить шаблон.',
        };
      }
    },
    [userId, selectedVersionId],
  );

  const currentReadiness =
    selected &&
    readiness?.versionId === selectedVersionId
      ? readiness
      : null;

  const canCreate =
    Boolean(selected) &&
    currentReadiness?.result?.isReady === true &&
    !isSaving;

  function selectTemplate(versionId: UUID) {
    setSelectedVersionId(versionId);
    setSaveError(null);
  }

  function changeSearch(value: string) {
    setSearch(value);
    setSelectedVersionId(null);
    setSaveError(null);
  }

  function changeType(value: TypeFilter) {
    setType(value);
    setSelectedVersionId(null);
    setSaveError(null);
  }

  async function handleCreate() {
    if (
      !canCreate ||
      !selectedVersionId ||
      savingRef.current
    ) {
      return;
    }

    savingRef.current = true;
    setIsSaving(true);
    setSaveError(null);

    try {
      await workoutRepository.create(
        userId,
        {
          workoutDate: date,
          templateVersionId: selectedVersionId,
        },
      );
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : 'Не удалось создать тренировку.',
      );

      return;
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }

    onCreated();
  }

  return (
    <div className="workout-create">
      <div className="workout-create-header">
        <button
          type="button"
          className="workout-create-back"
          aria-label="Назад в календарь"
          disabled={isSaving}
          onClick={onCancel}
        >
          <ArrowLeft size={22} />
        </button>

        <h1>Добавить тренировку</h1>
      </div>

      <p className="workout-create-date">
        {formatCalendarDay(date)}
      </p>

      <div className="workout-create-search">
        <Search size={20} />

        <input
          type="search"
          placeholder="Поиск шаблона"
          aria-label="Поиск шаблона"
          value={search}
          disabled={isSaving}
          onChange={event =>
            changeSearch(event.target.value)
          }
        />
      </div>

      <div className="workout-create-filters">
        {FILTERS.map(filter => (
          <button
            key={filter.value}
            type="button"
            aria-pressed={type === filter.value}
            className={
              type === filter.value
                ? 'workout-create-filter active'
                : 'workout-create-filter'
            }
            disabled={isSaving}
            onClick={() =>
              changeType(filter.value)
            }
          >
            {filter.label}
          </button>
        ))}
      </div>

      {!library ? (
        <p>Загрузка шаблонов...</p>
      ) : library.error ? (
        <p role="alert" className="workout-create-error">
          {library.error}
        </p>
      ) : filtered.length === 0 ? (
        <div className="workout-create-empty">
          <strong>
            {templates.length === 0
              ? 'Нет доступных шаблонов'
              : 'Шаблоны не найдены'}
          </strong>

          <p>
            {templates.length === 0
              ? 'Создайте шаблон в разделе «Шаблоны».'
              : 'Попробуйте изменить поиск или фильтр.'}
          </p>
        </div>
      ) : (
        <div className="workout-create-list">
          {filtered.map(item => {
            const version = item.currentVersion;

            const isSelected =
              version.id === selectedVersionId;

            return (
              <div
                key={version.id}
                className={
                  isSelected
                    ? 'workout-create-card selected'
                    : 'workout-create-card'
                }
              >
                <button
                  type="button"
                  className="workout-create-template"
                  aria-pressed={isSelected}
                  disabled={isSaving}
                  onClick={() =>
                    selectTemplate(version.id)
                  }
                >
                  <span className="workout-create-template-info">
                    <strong>{version.name}</strong>

                    <span className="workout-create-meta">
                      {TYPE_LABELS[version.workoutType]}
                      {' · Версия '}
                      {version.versionNumber}
                    </span>

                    <span className="workout-create-meta">
                      Упражнений: {item.exerciseCount}
                      {' · Подходов: '}
                      {item.setCount}
                    </span>
                  </span>

                  {isSelected
                    ? <CheckCircle2 size={22} />
                    : <Circle size={22} />}
                </button>

                {isSelected && (
                  <div
                    className="workout-create-readiness"
                    aria-live="polite"
                  >
                    {!currentReadiness ? (
                      <p>Проверка шаблона...</p>
                    ) : currentReadiness.error ? (
                      <p className="workout-create-error">
                        {currentReadiness.error}
                      </p>
                    ) : currentReadiness.result && (
                      <>
                        {currentReadiness.result.isReady && (
                          <div className="workout-create-ready">
                            <CheckCircle2 size={18} />
                            Шаблон готов к выполнению
                          </div>
                        )}

                        {currentReadiness.result.errors.map(
                          (issue, index) => (
                            <div
                              key={`${issue.code}-${index}`}
                              className="workout-create-error"
                            >
                              <AlertCircle size={18} />
                              <span>{issue.message}</span>
                            </div>
                          ),
                        )}

                        {currentReadiness.result.warnings.map(
                          (issue, index) => (
                            <div
                              key={`${issue.code}-${index}`}
                              className="workout-create-warning"
                            >
                              <AlertTriangle size={18} />
                              <span>{issue.message}</span>
                            </div>
                          ),
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {saveError && (
        <p
          role="alert"
          className="workout-create-error"
        >
          {saveError}
        </p>
      )}

      <div className="workout-create-actions">
        <button
          type="button"
          className="workout-create-submit"
          disabled={!canCreate}
          onClick={handleCreate}
        >
          {isSaving
            ? 'Создание...'
            : 'Создать тренировку'}
        </button>

        <button
          type="button"
          className="workout-create-cancel"
          disabled={isSaving}
          onClick={onCancel}
        >
          Отмена
        </button>
      </div>
    </div>
  );
}
