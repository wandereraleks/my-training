
import { useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';

export default function PwaUpdate() {
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateError, setUpdateError] = useState(false);

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(swUrl, registration) {
      console.info(
        'Service Worker registered',
        swUrl,
        registration,
      );
    },

    onRegisterError(error) {
      console.error(
        'Service Worker registration failed',
        error,
      );
    },
  });

  async function handleUpdate() {
    setIsUpdating(true);
    setUpdateError(false);

    try {
      await updateServiceWorker(true);
    } catch (error) {
      console.error('Application update failed', error);
      setUpdateError(true);
      setIsUpdating(false);
    }
  }

  function handleClose() {
    setNeedRefresh(false);
    setOfflineReady(false);
    setUpdateError(false);
  }

  if (!needRefresh && !offlineReady) {
    return null;
  }

  return (
    <aside
      className="pwa-notification"
      aria-label="Обновление приложения"
      role="status"
    >
      <div className="pwa-notification-header">
        <RefreshCw size={20} aria-hidden="true" />

        <strong>
          {needRefresh
            ? 'Доступна новая версия'
            : 'Приложение готово к работе офлайн'}
        </strong>

        <button
          type="button"
          className="pwa-close-button"
          onClick={handleClose}
          disabled={isUpdating}
          aria-label="Закрыть уведомление"
        >
          <X size={20} />
        </button>
      </div>

      {needRefresh && (
        <>
          <p>
            Обнови My Training, чтобы получить
            последние изменения.
          </p>

          {updateError && (
            <p role="alert">
              Не удалось обновить приложение.
              Попробуй ещё раз.
            </p>
          )}

          <div className="pwa-notification-actions">
            <button
              type="button"
              className="pwa-secondary-button"
              onClick={handleClose}
              disabled={isUpdating}
            >
              Позже
            </button>

            <button
              type="button"
              className="pwa-primary-button"
              onClick={handleUpdate}
              disabled={isUpdating}
            >
              {isUpdating
                ? 'Обновление...'
                : 'Обновить'}
            </button>
          </div>
        </>
      )}
    </aside>
  );
}
