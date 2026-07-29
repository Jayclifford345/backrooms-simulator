/**
 * The React <-> sim bridge.
 *
 * The panels re-render when a frame arrives; the map does not go through React at
 * all. `useSyncExternalStore` is the right primitive here — it handles tearing and
 * concurrent rendering correctly, and it means there is no state library to
 * configure for what amounts to two observables.
 */
import { useCallback, useSyncExternalStore } from 'react';
import type { SimSource } from '../source/SimSource';
import { store, type ViewState } from '../state/store';

export function useView(): ViewState {
  return useSyncExternalStore(
    useCallback((cb: () => void) => store.subscribe(cb), []),
    () => store.get(),
  );
}

/**
 * Re-render on every frame from the source.
 *
 * Returns a monotonically increasing counter rather than the frame itself. Frames
 * are mutated in place by the source, so returning the object would make
 * `useSyncExternalStore`'s identity check see no change; a tick counter is honest
 * about the fact that everything below re-reads current state.
 */
export function useSimTick(source: SimSource): number {
  return useSyncExternalStore(
    useCallback((cb: () => void) => source.subscribe(cb), [source]),
    () => source.getFrame()?.tickSeq ?? 0,
  );
}

export function useStatus(source: SimSource): string {
  return useSyncExternalStore(
    useCallback((cb: () => void) => source.subscribe(cb), [source]),
    () => source.status,
  );
}
