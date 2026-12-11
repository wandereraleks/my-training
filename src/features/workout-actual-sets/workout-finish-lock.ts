import { useSyncExternalStore } from 'react';

let locked = false;
let navigationPending = false;
let stretchingPending = 0;

const listeners = new Set<() => void>();

function notify() {
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function isWorkoutFinishLocked(): boolean {
  return locked;
}

export function useWorkoutFinishLocked(): boolean {
  return useSyncExternalStore(
    subscribe,
    isWorkoutFinishLocked,
    isWorkoutFinishLocked,
  );
}

export function acquireWorkoutFinishLock(): boolean {
  if (
    locked ||
    navigationPending ||
    stretchingPending > 0
  ) {
    return false;
  }

  locked = true;
  notify();

  return true;
}

export function releaseWorkoutFinishLock(): void {
  locked = false;
  notify();
}

export function beginWorkoutNavigation(): boolean {
  if (locked || navigationPending) {
    return false;
  }

  navigationPending = true;
  return true;
}

export function endWorkoutNavigation(): void {
  navigationPending = false;
}

export function beginStretchingOperation(): boolean {
  if (locked) return false;

  stretchingPending += 1;
  return true;
}

export function endStretchingOperation(): void {
  stretchingPending = Math.max(
    0,
    stretchingPending - 1,
  );
}
