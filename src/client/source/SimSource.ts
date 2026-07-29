/**
 * The only thing the UI knows about the simulation.
 *
 * Everything the renderer and the panels read goes through this interface, so the
 * UI has no idea whether the world lives in a WebSocket, a worker, or a fixture.
 * That is what would let this move off a server later without touching a component.
 */
import type {
  EntityWireInfo,
  LevelWireInfo,
  LogEvent,
  SimFrame,
  WandererHistory,
  WandererWireInfo,
} from '../../shared/protocol';

export type SourceStatus = 'connecting' | 'live' | 'reconnecting' | 'offline';

export interface AwayDigest {
  awaySimSec: number;
  eventsMissed: number;
  highlights: LogEvent[];
}

export interface SimSource {
  readonly status: SourceStatus;
  /** Null until the first frame arrives. */
  getFrame(): SimFrame | null;
  getLevels(): LevelWireInfo[];
  getEntityTable(): EntityWireInfo[];
  getWanderer(id: number): WandererWireInfo | undefined;
  getAllWanderers(): WandererWireInfo[];
  /** Newest last. Bounded. */
  getFeed(): LogEvent[];
  /** Set once on reconnect if time passed; cleared by the UI when dismissed. */
  takeAwayDigest(): AwayDigest | null;
  /** True when this server lets viewers change speed. */
  allowsControl(): boolean;

  /** Which levels need dot positions. Called when the viewer switches level. */
  setInterest(levelIds: string[], pinnedWandererId: number | null): void;
  requestHistory(wandererId: number): Promise<WandererHistory | null>;
  /** Shared world: this changes speed for every viewer. */
  setSpeed(simScale: number): void;
  setPaused(paused: boolean): void;

  /** Fires on every frame and on status changes. */
  subscribe(fn: () => void): () => void;
}
