
import { useState } from 'react';

import {
  useNavigate,
  useSearchParams,
} from 'react-router-dom';

import {
  Plus,
  Search,
  SlidersHorizontal,
  ClipboardList,
  AlertCircle,
  LoaderCircle,
} from 'lucide-react';

import {
  DEFAULT_TEMPLATE_FILTERS,
  TEMPLATE_TYPE_OPTIONS,
  type TemplateLibraryFilters,
} from './types';

import { useTemplateLibrary } from './hooks/useTemplateLibrary';

import TemplateListItem from './components/TemplateListItem';
import TemplateFilters from './components/TemplateFilters';

import './templates.css';

export default function TemplatesPage() {
  const navigate = useNavigate();

  const [searchParams, setSearchParams] = useSearchParams();

  const [showFilters, setShowFilters] = useState(false);

  const requestedType = searchParams.get('type');

  const workoutType =
    TEMPLATE_TYPE_OPTIONS.find(
      option => option.value === requestedType,
    )?.value ?? 'ALL';

  const filters: TemplateLibraryFilters = {
    search: searchParams.get('q') ?? '',
    workoutType,
    includeArchived: searchParams.get('archived') === '1',
    sortOrder:
      searchParams.get('sort') === 'NAME_DESC'
        ? 'NAME_DESC'
        : 'NAME_ASC',
  };

  function setFilters(next: TemplateLibraryFilters) {
    const params = new URLSearchParams();

    if (next.search) {
      params.set('q', next.search);
    }

    if (next.workoutType !== 'ALL') {
      params.set('type', next.workoutType);
    }

    if (next.includeArchived) {
      params.set('archived', '1');
    }

    if (next.sortOrder !== 'NAME_ASC') {
      params.set('sort', next.sortOrder);
    }

    setSearchParams(params, { replace: true });
  }

  function openTemplate(path: string) {
    const query = searchParams.toString();

    navigate(
      query ? `${path}?${query}` : path,
    );
  }

  const {
    items,
    totalCount,
    activeCount,
    filteredCount,
    isLoading,
    error,
  } = useTemplateLibrary(filters);

  const hasFilters =
    filters.search !== '' ||
    filters.workoutType !== 'ALL' ||
    filters.includeArchived ||
    filters.sortOrder !== 'NAME_ASC';

  return (
    <div className="templates-page">
      <div className="templates-heading">
        <h1>Шаблоны</h1>

        <button
          type="button"
          className="template-primary-button"
          onClick={() => openTemplate('/templates/new')}
        >
          <Plus size={20} />
          Создать
        </button>
      </div>

      <div className="template-search-row">
        <div className="template-search">
          <Search size={20} />

          <input
            type="search"
            aria-label="Поиск шаблонов"
            placeholder="Поиск шаблонов"
            value={filters.search}
            onChange={event =>
              setFilters({
                ...filters,
                search: event.target.value,
              })
            }
          />
        </div>

        <button
          type="button"
          className={
            `template-filter-toggle ${
              showFilters || hasFilters ? 'is-active' : ''
            }`
          }
          aria-label="Фильтры"
          aria-expanded={showFilters}
          onClick={() => setShowFilters(value => !value)}
        >
          <SlidersHorizontal size={22} />
        </button>
      </div>

      <div className="template-type-chips">
        {TEMPLATE_TYPE_OPTIONS.map(option => (
          <button
            key={option.value}
            type="button"
            aria-pressed={filters.workoutType === option.value}
            className={
              `template-chip ${
                filters.workoutType === option.value
                  ? 'is-active'
                  : ''
              }`
            }
            onClick={() =>
              setFilters({
                ...filters,
                workoutType: option.value,
              })
            }
          >
            {option.label}
          </button>
        ))}
      </div>

      {showFilters && (
        <TemplateFilters
          filters={filters}
          onChange={setFilters}
        />
      )}

      {isLoading ? (
        <div className="template-empty-state" role="status">
          <LoaderCircle
            size={32}
            className="template-spinner"
          />
          <p>Загрузка шаблонов...</p>
        </div>
      ) : error ? (
        <div className="template-empty-state" role="alert">
          <AlertCircle size={32} />
          <strong>Не удалось загрузить шаблоны</strong>
          <p>{error}</p>
        </div>
      ) : (
        <>
          <div className="template-results-count">
            Найдено: {filteredCount} · Активных: {activeCount}
          </div>

          {items.length > 0 ? (
            <div className="template-list">
              {items.map(item => (
                <TemplateListItem
                  key={item.template.id}
                  item={item}
                  onClick={() =>
                    openTemplate(
                      `/templates/${encodeURIComponent(item.template.id)}`,
                    )
                  }
                />
              ))}
            </div>
          ) : (
            <div className="template-empty-state">
              {totalCount === 0 ? (
                <>
                  <ClipboardList size={40} />
                  <strong>Пока нет шаблонов</strong>
                  <p>Создай первый шаблон тренировки.</p>

                  <button
                    type="button"
                    className="template-primary-button"
                    onClick={() =>
                      openTemplate('/templates/new')
                    }
                  >
                    <Plus size={20} />
                    Создать шаблон
                  </button>
                </>
              ) : (
                <>
                  <Search size={36} />
                  <strong>Шаблоны не найдены</strong>
                  <p>Попробуй изменить параметры поиска.</p>

                  <button
                    type="button"
                    className="template-secondary-button"
                    onClick={() =>
                      setFilters({
                        ...DEFAULT_TEMPLATE_FILTERS,
                      })
                    }
                  >
                    Сбросить фильтры
                  </button>
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
