/**
 * Viewer state: what you are looking at, not what is happening.
 *
 * A tiny observable rather than a state library. There are six fields and one
 * consumer tree; Redux or Zustand here would be more configuration than code.
 *
 * Deliberately separate from `SimSource`: the sim is shared across every viewer, but
 * which level you have open and who you have selected are yours alone.
 */
export type CameraMode = 'auto' | 'follow' | 'free';

export interface ViewState {
  activeLevelId: string;
  selectedWandererId: number | null;
  cameraMode: CameraMode;
  /** Follow a selected wanderer across level changes by switching the tab. */
  followAcrossLevels: boolean;
  /** After idle, cut to wherever the drama is. Makes this worth leaving open. */
  autoDirector: boolean;
  showLegend: boolean;
  reducedMotion: boolean;
  /** Which panel is showing on narrow layouts. */
  mobileTab: 'who' | 'log' | 'lore';
  introSeen: boolean;
}

const SETTINGS_KEY = 'bs.settings';

function loadSettings(): Partial<ViewState> {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw === null) return {};
    return JSON.parse(raw) as Partial<ViewState>;
  } catch {
    return {};
  }
}

/** Honour the OS setting by default, and let the user override it. */
function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export class Store {
  private state: ViewState;
  private readonly listeners = new Set<() => void>();

  constructor() {
    const saved = loadSettings();
    this.state = {
      activeLevelId: '0',
      selectedWandererId: null,
      cameraMode: 'auto',
      followAcrossLevels: saved.followAcrossLevels ?? true,
      autoDirector: saved.autoDirector ?? true,
      showLegend: saved.showLegend ?? true,
      reducedMotion: saved.reducedMotion ?? prefersReducedMotion(),
      mobileTab: 'who',
      introSeen: saved.introSeen ?? false,
    };
  }

  get(): ViewState {
    return this.state;
  }

  set(patch: Partial<ViewState>): void {
    const next = { ...this.state, ...patch };
    // Cheap identity check: nothing re-renders if nothing changed.
    let changed = false;
    for (const k of Object.keys(patch) as Array<keyof ViewState>) {
      if (this.state[k] !== next[k]) changed = true;
    }
    if (!changed) return;
    this.state = next;
    this.persist();
    for (const fn of this.listeners) fn();
  }

  private persist(): void {
    try {
      const { followAcrossLevels, autoDirector, showLegend, reducedMotion, introSeen } = this.state;
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ followAcrossLevels, autoDirector, showLegend, reducedMotion, introSeen }),
      );
    } catch {
      // Private browsing, or storage full. Settings are disposable.
    }
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
}

export const store = new Store();
