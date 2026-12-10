import {
  createContext,
  useContext,
} from 'react';

export type FlushField = () => Promise<void>;

export interface ActualSetSaveContextValue {
  register: (
    id: string,
    flush: FlushField,
  ) => () => void;

  trackOperation: (
    operation: Promise<void>,
  ) => Promise<void>;

  registerGuard: (
    id: string,
    guard: FlushField,
  ) => () => void;

  flushFields: () => Promise<void>;

  flushAll: () => Promise<void>;
}

export const ActualSetSaveContext =
  createContext<ActualSetSaveContextValue | null>(
    null,
  );

export function useActualSetSaveContext() {
  return useContext(ActualSetSaveContext);
}
