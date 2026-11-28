
import { useState } from 'react';

import {
  Plus,
  Search,
  SlidersHorizontal,
  ClipboardList,
  AlertCircle,
  LoaderCircle,
  ArrowLeft,
} from 'lucide-react';

import type { UUID } from '../../entities/base';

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
  const [filters, setFilters] =
    useState<TemplateLibraryFilters>({
      ...DEFAULT_TEMPLATE_FILTERS,
    });

  const [showFilters, setShowFilters] = useState(false);

  const [selectedTemplate, setSelectedTemplate] =
    useState<UUID | 'NEW' | null>(null);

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

  if (selectedTemplate !== null) {
    const selected = items.find(
      item => item.template.id === selectedTemplate,
    );

    return (
      <div className="templates-page">
        <button
          type="button"
          className="template-secondary-button"
          onClick={() => setSelectedTemplate(null)}
        >
          <ArrowLeft size={18} />
          К шаблонам
        </button>

        <h1>
          {selectedTemplate === 'NEW'
            ? 'Новый шаблон'
            : selected?.currentVersion.name ?? 'Шаблон'}
        </h1>

        <div className="template-empty-state">
          <ClipboardList size={36} />

          <p>
            Создание и редактирование шаблонов
            появятся на следующем этапе.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="templates-page">
      <div className="templates-heading">
        <h1>Шаблоны</h1>

        <button
          type="button"
          className="template-primary-button"
          onClick={() => setSelectedTemplate('NEW')}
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
              setFilters(previous => ({
                ...previous,
                search: event.target.value,
              }))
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
              setFilters(previous => ({
                ...previous,
                workoutType: option.value,
              }))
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
                    setSelectedTemplate(item.template.id)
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

                  <p>
                    Создай первый шаблон тренировки.
                  </p>

                  <button
                    type="button"
                    className="template-primary-button"
                    onClick={() => setSelectedTemplate('NEW')}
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
