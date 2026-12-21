import { useEffect, useRef, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';

import type { UUID } from '../../entities/base';

import {
  createWorkoutExcel,
  readWorkoutExportRows,
} from './workout-export';

import './workout-export.css';

interface Props {
  userId: UUID;
}

interface ExportFile {
  url: string;
  name: string;
  rowCount: number;
}

export default function WorkoutExportCard({
  userId,
}: Props) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');
  const [file, setFile] = useState<ExportFile | null>(null);

  const urlRef = useRef<string | null>(null);
  const busyRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      if (urlRef.current) {
        URL.revokeObjectURL(urlRef.current);
        urlRef.current = null;
      }
    };
  }, []);

  function clearFile() {
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }

    setFile(null);
    setError('');
  }

  async function prepareExport() {
    if (busyRef.current) return;

    clearFile();

    if (from && to && from > to) {
      setError(
        'Дата начала должна быть не позже даты окончания.',
      );
      return;
    }

    busyRef.current = true;
    setIsBusy(true);

    try {
      const rows = await readWorkoutExportRows(userId, {
        from: from || undefined,
        to: to || undefined,
      });

      if (!mountedRef.current) return;

      if (rows.length === 0) {
        setError(
          'За выбранный период нет выполненных подходов.',
        );
        return;
      }

      const blob = createWorkoutExcel(rows);
      const url = URL.createObjectURL(blob);

      urlRef.current = url;

      setFile({
        url,
        name: from || to
          ? `my-training-${from || 'start'}-${to || 'end'}.xlsx`
          : 'my-training-workouts.xlsx',
        rowCount: rows.length,
      });
    } catch (cause) {
      if (mountedRef.current) {
        setError(
          cause instanceof Error
            ? cause.message
            : 'Не удалось подготовить Excel.',
        );
      }
    } finally {
      busyRef.current = false;

      if (mountedRef.current) {
        setIsBusy(false);
      }
    }
  }

  return (
    <section
      className="settings-card workout-export"
      aria-busy={isBusy}
    >
      <div className="settings-card-heading">
        <FileSpreadsheet size={22} aria-hidden="true" />
        <h2>Экспорт тренировок</h2>
      </div>

      <p className="workout-export-hint">
        Оставь даты пустыми для выгрузки за всё время.
      </p>

      <div className="workout-export-period">
        <label>
          Дата с

          <input
            type="date"
            value={from}
            disabled={isBusy}
            onChange={event => {
              clearFile();
              setFrom(event.target.value);
            }}
          />
        </label>

        <label>
          Дата по

          <input
            type="date"
            value={to}
            disabled={isBusy}
            onChange={event => {
              clearFile();
              setTo(event.target.value);
            }}
          />
        </label>
      </div>

      <button
        type="button"
        className="workout-export-button"
        disabled={isBusy}
        onClick={() => void prepareExport()}
      >
        <FileSpreadsheet size={20} aria-hidden="true" />

        {isBusy
          ? 'Подготовка файла…'
          : 'Подготовить Excel'}
      </button>

      {file && (
        <>
          <p role="status" className="workout-export-hint">
            Готово. Подходов в файле: {file.rowCount}
          </p>

          <a
            className="workout-export-button"
            href={file.url}
            download={file.name}
          >
            <Download size={20} aria-hidden="true" />
            Скачать Excel
          </a>
        </>
      )}

      {error && (
        <p role="alert" className="workout-export-error">
          {error}
        </p>
      )}
    </section>
  );
}
