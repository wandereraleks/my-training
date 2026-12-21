import WorkoutExportCard from
  '../../features/workout-export/WorkoutExportCard';

import CatalogImportCard from
  '../../features/exercise-catalog-import/components/CatalogImportCard';


import { UserRound, Database } from 'lucide-react';

import { useUser } from '../../app/providers/useUser';



export default function SettingsPage() {
  const { currentUser } = useUser();

  return (
    <div className="settings-page">
      <h1>Настройки</h1>

      <section className="settings-card">
        <div className="settings-card-heading">
          <UserRound size={22} aria-hidden="true" />
          <h2>Профиль</h2>
        </div>

        <div className="settings-field">
          <span>Имя</span>
          <strong>
            {currentUser.displayName || 'Не указано'}
          </strong>
        </div>

        <div className="settings-field">
          <span>Тип профиля</span>
          <strong>Локальный</strong>
        </div>

        <div className="settings-field">
          <span>Дата создания</span>
          <strong>
            {new Date(
              currentUser.createdAt,
            ).toLocaleDateString('ru-RU')}
          </strong>
        </div>
      </section>

      <section className="settings-card">
        <div className="settings-card-heading">
          <Database size={22} aria-hidden="true" />
          <h2>Хранилище данных</h2>
        </div>

        <div className="settings-field">
          <span>База данных</span>
          <strong>IndexedDB</strong>
        </div>

        <div className="settings-field">
          <span>Хранение</span>
          <strong>На устройстве</strong>
        </div>

        <div className="settings-field">
          <span>Облачная синхронизация</span>
          <strong>Недоступна</strong>
        </div>
      </section>

      <CatalogImportCard
        userId={currentUser.id}
      />

      <WorkoutExportCard
        userId={currentUser.id}
      />

      <section className="settings-card">
        <h2>Статистика хранилища</h2>
        <p>Временно недоступна. Проводится диагностика.</p>
      </section>
    </div>
  );
}
