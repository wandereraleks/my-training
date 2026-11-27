
import { useState } from 'react';
import { Search } from 'lucide-react';

import type {
  UUID,
} from '../../../entities/base';

import type {
  Equipment,
} from '../../../entities/exercise/model';

interface EquipmentSelectorProps {
  equipment: Equipment[];
  value: UUID[];
  onChange: (value: UUID[]) => void;
}

function normalize(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase('ru')
    .replace(/ё/g, 'е');
}

export default function EquipmentSelector({
  equipment,
  value,
  onChange,
}: EquipmentSelectorProps) {
  const [search, setSearch] = useState('');

  const filtered = equipment
    .filter((item) =>
      normalize(item.name).includes(
        normalize(search),
      ),
    )
    .sort((a, b) =>
      a.name.localeCompare(b.name, 'ru'),
    );

  function toggleEquipment(id: UUID) {
    onChange(
      value.includes(id)
        ? value.filter((item) => item !== id)
        : [...value, id],
    );
  }

  return (
    <div className="equipment-selector">
      <div className="form-search">
        <Search size={18} />

        <input
          type="search"
          aria-label="Поиск оборудования"
          placeholder="Поиск оборудования..."
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
        />
      </div>

      <p className="form-hint">
        Выбрано: {value.length}
      </p>

      <div className="equipment-options">
        {filtered.map((item) => (
          <label
            key={item.id}
            className="form-checkbox"
          >
            <input
              type="checkbox"
              checked={value.includes(item.id)}
              onChange={() =>
                toggleEquipment(item.id)
              }
            />

            <span>{item.name}</span>
          </label>
        ))}

        {filtered.length === 0 && (
          <p className="form-hint">
            Оборудование не найдено
          </p>
        )}
      </div>
    </div>
  );
}
