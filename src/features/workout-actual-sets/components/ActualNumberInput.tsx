import {
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';

import { Minus, Plus } from 'lucide-react';

import {
  useActualSetSaveContext,
} from '../actual-set-save-context';

interface Props {
  label: string;
  value: number | null;
  step?: number;
  min?: number;
  max?: number;
  integer?: boolean;
  disabled?: boolean;
  onChange: (value: number | null) => Promise<void>;
}

type SaveStatus =
  | 'CLEAN'
  | 'DIRTY'
  | 'SAVING'
  | 'SAVED'
  | 'ERROR';

interface FieldState {
  raw: string;
  revision: number;
  status: SaveStatus;
  error: string;
}

interface Submission {
  revision: number;
  value: number | null;
  promise: Promise<void>;
}

function formatValue(value: number | null): string {
  return value === null ? '' : String(value);
}

export default function ActualNumberInput({
  label,
  value,
  step = 1,
  min,
  max,
  integer = false,
  disabled = false,
  onChange,
}: Props) {
  const fieldId = useId();
  const coordinator = useActualSetSaveContext();

  const [state, setState] = useState<FieldState>({
    raw: formatValue(value),
    revision: 0,
    status: 'CLEAN',
    error: '',
  });

  const stateRef = useRef(state);
  const observedRef = useRef(value);
  const savedRef = useRef(value);

  const submissionRef =
    useRef<Submission | null>(null);

  const pendingRef = useRef(
    new Set<Promise<void>>(),
  );

  const flushRef = useRef<
    () => Promise<void>
  >(async () => {});

  const safeStep =
    Number.isFinite(step) && step > 0
      ? step
      : 1;

  function publish(next: FieldState) {
    stateRef.current = next;
    setState(next);
  }

  useEffect(() => {
    observedRef.current = value;

    const current = stateRef.current;

    if (current.status === 'CLEAN') {
      savedRef.current = value;

      const next: FieldState = {
        ...current,
        raw: formatValue(value),
      };

      stateRef.current = next;
      setState(next);
      return;
    }

    if (
      current.status === 'SAVED' &&
      value === savedRef.current
    ) {
      const next: FieldState = {
        ...current,
        raw: formatValue(value),
        status: 'CLEAN',
      };

      stateRef.current = next;
      setState(next);
    }
  }, [value]);

  function updateDraft(raw: string) {
    publish({
      raw,
      revision: stateRef.current.revision + 1,
      status: 'DIRTY',
      error: '',
    });
  }

  function parseDraft(raw: string): number | null {
    const normalized = raw.trim().replace(',', '.');

    if (normalized === '') {
      return null;
    }

    if (!/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) {
      throw new Error('Укажите корректное число.');
    }

    const next = Number(normalized);

    if (
      !Number.isFinite(next) ||
      (min !== undefined && next < min) ||
      (max !== undefined && next > max) ||
      (integer && !Number.isInteger(next))
    ) {
      throw new Error('Укажите допустимое значение.');
    }

    return next;
  }

  async function flush(
    retry = false,
  ): Promise<void> {
    const current = stateRef.current;
    const previous = submissionRef.current;

    if (
      current.status === 'ERROR' &&
      !retry
    ) {
      throw new Error(current.error);
    }

    if (
      current.status === 'SAVING' &&
      previous?.revision === current.revision
    ) {
      await previous.promise;
      return;
    }

    if (
      current.status === 'CLEAN' ||
      current.status === 'SAVED'
    ) {
      return;
    }

    let next: number | null;

    try {
      next = parseDraft(current.raw);
    } catch (error) {
      publish({
        ...current,
        status: 'ERROR',
        error: error instanceof Error
          ? error.message
          : 'Некорректное значение.',
      });

      throw error;
    }

    const revision = current.revision;

    publish({
      ...current,
      status: 'SAVING',
      error: '',
    });

    const promise = Promise.resolve()
      .then(async () => {
        await onChange(next);

        savedRef.current = next;

        if (
          stateRef.current.revision === revision
        ) {
          publish({
            raw: formatValue(next),
            revision,
            status: 'SAVED',
            error: '',
          });
        }
      })
      .catch(error => {
        if (
          stateRef.current.revision === revision
        ) {
          publish({
            ...stateRef.current,
            status: 'ERROR',
            error: error instanceof Error
              ? error.message
              : 'Не удалось сохранить значение.',
          });
        }

        throw error;
      });

    const tracked = promise.finally(() => {
      pendingRef.current.delete(tracked);
    });

    pendingRef.current.add(tracked);

    submissionRef.current = {
      revision,
      value: next,
      promise: tracked,
    };

    await tracked;
  }

  async function flushBarrier(): Promise<void> {
    await flush(false);

    while (pendingRef.current.size > 0) {
      await Promise.allSettled(
        Array.from(pendingRef.current),
      );
    }

    const current = stateRef.current;

    if (current.status === 'ERROR') {
      throw new Error(current.error);
    }

    if (
      current.status === 'DIRTY' ||
      current.status === 'SAVING'
    ) {
      await flushBarrier();
    }
  }

  useEffect(() => {
    flushRef.current = flushBarrier;
  });

  useEffect(() => {
    return coordinator?.register(
      fieldId,
      async () => {
        await flushRef.current();
      },
    );
  }, [coordinator, fieldId]);

  function commitDraft(retry = false) {
    void flush(retry).catch(() => {
      // Ошибка остаётся в состоянии поля.
    });
  }

  function cancelDraft() {
    const current = stateRef.current;

    if (
      current.status !== 'DIRTY' &&
      current.status !== 'ERROR'
    ) {
      return;
    }

    const previous = submissionRef.current;

    const revision = current.revision + 1;

    if (previous) {
      publish({
        raw: formatValue(previous.value),
        revision,
        status: 'SAVING',
        error: '',
      });

      const promise = previous.promise.then(
        () => {
          if (
            stateRef.current.revision === revision
          ) {
            publish({
              raw: formatValue(savedRef.current),
              revision,
              status:
                observedRef.current === savedRef.current
                  ? 'CLEAN'
                  : 'SAVED',
              error: '',
            });
          }
        },
        () => {
          if (
            stateRef.current.revision === revision
          ) {
            publish({
              raw: formatValue(savedRef.current),
              revision,
              status:
                observedRef.current === savedRef.current
                  ? 'CLEAN'
                  : 'SAVED',
              error: '',
            });
          }
        },
      );

      submissionRef.current = {
        revision,
        value: previous.value,
        promise,
      };

      return;
    }

    publish({
      raw: formatValue(savedRef.current),
      revision,
      status: 'CLEAN',
      error: '',
    });
  }

  function adjust(direction: number) {
    if (disabled) {
      return;
    }

    let parsed: number | null;

    try {
      parsed = parseDraft(stateRef.current.raw);
    } catch (error) {
      publish({
        ...stateRef.current,
        status: 'ERROR',
        error: error instanceof Error
          ? error.message
          : 'Некорректное значение.',
      });

      return;
    }

    let next = Number(
      ((parsed ?? 0) + direction * safeStep)
        .toFixed(8),
    );

    if (min !== undefined) {
      next = Math.max(min, next);
    }

    if (max !== undefined) {
      next = Math.min(max, next);
    }

    updateDraft(String(next));
    commitDraft();
  }

  return (
    <div className="actual-number-field">
      <label className="actual-number-label">
        <span>{label}</span>

        <div className="actual-number-control">
          <button
            type="button"
            aria-label={`Уменьшить: ${label}`}
            disabled={disabled}
            onMouseDown={event => event.preventDefault()}
            onClick={() => adjust(-1)}
          >
            <Minus size={18} />
          </button>

          <input
            type="text"
            inputMode={integer ? 'numeric' : 'decimal'}
            value={state.raw}
            disabled={disabled}
            aria-invalid={state.status === 'ERROR'}
            onChange={event => {
              updateDraft(event.target.value);
            }}
            onBlur={() => commitDraft()}
            onKeyDown={event => {
              if (event.key === 'Enter') {
                event.preventDefault();
                commitDraft(true);
                event.currentTarget.blur();
              }

              if (event.key === 'Escape') {
                event.preventDefault();
                cancelDraft();
              }
            }}
          />

          <button
            type="button"
            aria-label={`Увеличить: ${label}`}
            disabled={disabled}
            onMouseDown={event => event.preventDefault()}
            onClick={() => adjust(1)}
          >
            <Plus size={18} />
          </button>
        </div>
      </label>

      {state.status === 'ERROR' && (
        <div className="actual-set-error" role="alert">
          <span>{state.error}</span>

          <button
            type="button"
            disabled={disabled}
            onClick={() => commitDraft(true)}
          >
            Повторить сохранение
          </button>
        </div>
      )}
    </div>
  );
}
