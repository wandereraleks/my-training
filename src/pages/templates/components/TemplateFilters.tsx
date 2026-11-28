
import {
  DEFAULT_TEMPLATE_FILTERS,
  type TemplateLibraryFilters,
  type TemplateSortOrder,
} from '../types';

interface Props {
  filters: TemplateLibraryFilters;
  onChange: (filters: TemplateLibraryFilters) => void;
}

export default function TemplateFilters({
  filters,
  onChange,
}: Props) {
  return (
    <section
      className="template-filters"
      aria-label="Фильтры шаблонов"
    >
      <label className="template-filter-field">
        <span>Сортировка</span>

        <select
          value={filters.sortOrder}
          onChange={event =>
            onChange({
              ...filters,
              sortOrder: event.target.value as TemplateSortOrder,
            })
          }
        >
          <option value="NAME_ASC">
            По названию А–Я
          </option>

          <option value="NAME_DESC">
            По названию Я–А
          </option>
        </select>
      </label>

      <label className="template-checkbox">
        <input
          type="checkbox"
          checked={filters.includeArchived}
          onChange={event =>
            onChange({
              ...filters,
              includeArchived: event.target.checked,
            })
          }
        />

        Показывать архивные
      </label>

      <button
        type="button"
        className="template-secondary-button"
        onClick={() =>
          onChange({ ...DEFAULT_TEMPLATE_FILTERS })
        }
      >
        Сбросить фильтры
      </button>
    </section>
  );
}
