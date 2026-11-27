
import {
  useState,
} from 'react';

import {
  useLiveQuery,
} from 'dexie-react-hooks';

import {
  Database,
  Image,
  Video,
  File,
  RefreshCw,
  Info,
  LoaderCircle,
} from 'lucide-react';

import {
  useUser,
} from '../../app/providers/useUser';

import {
  mediaFileRepository,
} from '../../db/repositories/media-file.repository';

import {
  formatFileSize,
} from '../../shared/lib/format-file-size';

import './storage-info.css';

export default function StorageInfo() {
  const { currentUser } = useUser();

  const [refreshKey, setRefreshKey] =
    useState(0);

  const result = useLiveQuery(
    async () => {
      try {
        const stats =
          await mediaFileRepository.getStorageStats(
            currentUser.id,
          );

        return {
          stats,
          error: null,
        };
      } catch (error) {
        return {
          stats: null,
          error:
            error instanceof Error
              ? error.message
              : 'Не удалось получить статистику',
        };
      }
    },
    [currentUser.id, refreshKey],
  );

  const [storageEstimate, setStorageEstimate] =
    useState<StorageEstimate | null>(null);

  const [isEstimating, setIsEstimating] =
    useState(false);

  const [estimateMessage, setEstimateMessage] =
    useState<string | null>(null);

  async function handleRefresh() {
    setRefreshKey((value) => value + 1);

    setIsEstimating(true);
    setEstimateMessage(null);
    setStorageEstimate(null);

    try {
      if (!navigator.storage?.estimate) {
        setEstimateMessage(
          'Браузер не предоставляет оценку хранилища',
        );

        return;
      }

      const estimate =
        await navigator.storage.estimate();

      setStorageEstimate(estimate);
    } catch {
      setEstimateMessage(
        'Не удалось получить оценку хранилища браузера',
      );
    } finally {
      setIsEstimating(false);
    }
  }

  const stats = result?.stats;

  const totalSize =
    stats?.totalSizeBytes ?? 0;

  const imagePercent =
    totalSize > 0
      ? (stats!.imageSizeBytes / totalSize) * 100
      : 0;

  const videoPercent =
    totalSize > 0
      ? (stats!.videoSizeBytes / totalSize) * 100
      : 0;

  const otherPercent =
    totalSize > 0
      ? (stats!.otherSizeBytes / totalSize) * 100
      : 0;

  return (
    <section className="storage-info">
      <header className="storage-info-header">
        <Database size={22} />

        <h2>Хранилище</h2>

        <button
          type="button"
          className="storage-refresh-button"
          aria-label="Обновить статистику хранилища"
          disabled={isEstimating}
          onClick={() => void handleRefresh()}
        >
          <RefreshCw
            size={19}
            className={
              isEstimating
                ? 'storage-spinner'
                : undefined
            }
          />
        </button>
      </header>

      {!result && (
        <div className="storage-loading">
          <LoaderCircle
            size={20}
            className="storage-spinner"
          />

          Загрузка статистики...
        </div>
      )}

      {result?.error && (
        <p
          className="storage-error"
          role="alert"
        >
          {result.error}
        </p>
      )}

      {stats && (
        <>
          <div className="storage-total">
            <span>
              Объём медиафайлов
            </span>

            <strong>
              {formatFileSize(totalSize)}
            </strong>

            <span>
              Всего файлов: {stats.totalFiles}
            </span>
          </div>

          <div
            className="storage-usage-bar"
            aria-hidden="true"
          >
            <div
              className="storage-bar-images"
              style={{
                width: `${imagePercent}%`,
              }}
            />

            <div
              className="storage-bar-videos"
              style={{
                width: `${videoPercent}%`,
              }}
            />

            <div
              className="storage-bar-other"
              style={{
                width: `${otherPercent}%`,
              }}
            />
          </div>

          <div className="storage-category">
            <Image
              size={20}
              className="storage-image-icon"
            />

            <div className="storage-category-info">
              <strong>Фотографии</strong>

              <span>
                {stats.imageFiles} файлов,
                включая миниатюры
              </span>
            </div>

            <strong>
              {formatFileSize(
                stats.imageSizeBytes,
              )}
            </strong>
          </div>

          <div className="storage-category">
            <Video
              size={20}
              className="storage-video-icon"
            />

            <div className="storage-category-info">
              <strong>Видео</strong>

              <span>
                {stats.videoFiles} файлов
              </span>
            </div>

            <strong>
              {formatFileSize(
                stats.videoSizeBytes,
              )}
            </strong>
          </div>

          {stats.otherFiles > 0 && (
            <div className="storage-category">
              <File size={20} />

              <div className="storage-category-info">
                <strong>Другие файлы</strong>

                <span>
                  {stats.otherFiles} файлов
                </span>
              </div>

              <strong>
                {formatFileSize(
                  stats.otherSizeBytes,
                )}
              </strong>
            </div>
          )}

          <div className="storage-browser-info">
            <h3>Хранилище браузера</h3>

            {storageEstimate ? (
              <>
                {storageEstimate.usage !==
                  undefined && (
                  <div className="storage-detail-row">
                    <span>Использовано</span>

                    <strong>
                      {formatFileSize(
                        storageEstimate.usage,
                      )}
                    </strong>
                  </div>
                )}

                {storageEstimate.quota !==
                  undefined && (
                  <div className="storage-detail-row">
                    <span>Оценочная квота</span>

                    <strong>
                      {formatFileSize(
                        storageEstimate.quota,
                      )}
                    </strong>
                  </div>
                )}

                <p className="storage-hint">
                  Значения приблизительные.
                  Квота может изменяться и не
                  гарантирует наличие свободного
                  места на устройстве.
                </p>
              </>
            ) : (
              <p className="storage-hint">
                {estimateMessage ??
                  'Нажмите кнопку обновления, чтобы получить оценку хранилища браузера.'}
              </p>
            )}
          </div>

          <div className="storage-notice">
            <Info size={18} />

            <p>
              Медиафайлы хранятся локально
              на этом устройстве и доступны
              без подключения к интернету.
              Очистка данных браузера может
              привести к их потере.
            </p>
          </div>
        </>
      )}
    </section>
  );
}
