import {
  useCallback,
  useMemo,
  useRef,
} from 'react';

import type {
  FlushField,
  ActualSetSaveContextValue,
} from './actual-set-save-context';

export function useActualSetSaveCoordinator():
  ActualSetSaveContextValue {
  const fieldsRef = useRef(
    new Map<string, FlushField>(),
  );

  const guardsRef = useRef(
    new Map<string, FlushField>(),
  );

  const registerGuard = useCallback(
    (id: string, guard: FlushField) => {
      guardsRef.current.set(id, guard);

      return () => {
        if (guardsRef.current.get(id) === guard) {
          guardsRef.current.delete(id);
        }
      };
    },
    [],
  );

  const operationsRef = useRef(
    new Set<Promise<void>>(),
  );

  const register = useCallback(
    (id: string, flush: FlushField) => {
      fieldsRef.current.set(id, flush);

      return () => {
        if (
          fieldsRef.current.get(id) === flush
        ) {
          fieldsRef.current.delete(id);
        }
      };
    },
    [],
  );

  const trackOperation = useCallback(
    (operation: Promise<void>) => {
      const tracked = operation.finally(() => {
        operationsRef.current.delete(tracked);
      });

      operationsRef.current.add(tracked);

      return tracked;
    },
    [],
  );

  const flushFields = useCallback(
    async () => {
      const fields = Array.from(
        fieldsRef.current.values(),
      );

      for (const flush of fields) {
        await flush();
      }
    },
    [],
  );

  const flushAll = useCallback(
    async () => {
      await flushFields();

      while (operationsRef.current.size > 0) {
        await Promise.all(
          Array.from(operationsRef.current),
        );
      }

      await flushFields();

      for (const guard of Array.from(
        guardsRef.current.values(),
      )) {
        await guard();
      }
    },
    [flushFields],
  );

  return useMemo(
    () => ({
      register,
      registerGuard,
      trackOperation,
      flushFields,
      flushAll,
    }),
    [
      register,
      registerGuard,
      trackOperation,
      flushFields,
      flushAll,
    ],
  );
}
