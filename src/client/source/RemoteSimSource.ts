/**
 * WebSocket client for the authoritative sim.
 *
 * Keeps the latest frame, the static tables from `hello`, and a bounded feed. It
 * reconnects with backoff, and on reconnect it asks the server what happened while
 * this browser was away — which is what powers the AWAY DIGEST card.
 */
import type {
  ClientMessage,
  EntityWireInfo,
  LevelWireInfo,
  LogEvent,
  ServerMessage,
  SimFrame,
  WandererHistory,
  WandererWireInfo,
} from '../../shared/protocol';
import type { AwayDigest, SimSource, SourceStatus } from './SimSource';

const FEED_CAP = 300;
const LAST_EVENT_KEY = 'bs.lastEventId';
const LAST_SEEN_KEY = 'bs.lastSeenWallMs';

export class RemoteSimSource implements SimSource {
  status: SourceStatus = 'connecting';

  private socket: WebSocket | null = null;
  private frame: SimFrame | null = null;
  private levels: LevelWireInfo[] = [];
  private entityTable: EntityWireInfo[] = [];
  private readonly wanderers = new Map<number, WandererWireInfo>();
  private feed: LogEvent[] = [];
  private digest: AwayDigest | null = null;
  private control = false;

  private interest: string[] = ['0'];
  private pinned: number | null = null;

  private readonly listeners = new Set<() => void>();
  private readonly pendingHistory = new Map<number, (h: WandererHistory | null) => void>();
  private nextRequestId = 1;
  private reconnectDelay = 500;
  private reconnectTimer: number | null = null;
  private closed = false;

  constructor(private readonly url: string) {
    this.connect();
    // Record when we were last here, so the digest can say how long we were gone.
    window.addEventListener('pagehide', () => this.rememberPosition());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') this.rememberPosition();
    });
  }

  private rememberPosition(): void {
    const last = this.feed[this.feed.length - 1];
    if (last !== undefined) localStorage.setItem(LAST_EVENT_KEY, String(last.id));
    localStorage.setItem(LAST_SEEN_KEY, String(Date.now()));
  }

  private connect(): void {
    if (this.closed) return;
    this.setStatus(this.frame === null ? 'connecting' : 'reconnecting');

    let socket: WebSocket;
    try {
      socket = new WebSocket(this.url);
    } catch {
      this.scheduleReconnect();
      return;
    }
    this.socket = socket;

    socket.onopen = () => {
      this.reconnectDelay = 500;
      this.send({ type: 'setInterest', levelIds: this.interest, pinnedWandererId: this.pinned });
      // Ask what we missed. Only meaningful if we have been here before.
      const lastEventId = Number(localStorage.getItem(LAST_EVENT_KEY) ?? 0);
      const lastSeen = Number(localStorage.getItem(LAST_SEEN_KEY) ?? 0);
      if (lastEventId > 0 && lastSeen > 0) {
        this.send({ type: 'resume', lastEventId, lastSeenWallMs: lastSeen });
      }
    };

    socket.onmessage = (ev: MessageEvent<string>) => {
      let msg: ServerMessage;
      try {
        msg = JSON.parse(ev.data) as ServerMessage;
      } catch {
        return;
      }
      this.handle(msg);
    };

    socket.onclose = () => {
      this.socket = null;
      this.rememberPosition();
      this.scheduleReconnect();
    };
    socket.onerror = () => {
      // onclose follows; nothing extra to do.
    };
  }

  private scheduleReconnect(): void {
    if (this.closed) return;
    this.setStatus(this.frame === null ? 'connecting' : 'reconnecting');
    if (this.reconnectTimer !== null) return;
    // Capped exponential backoff, so a stopped sim server does not spin the tab.
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, this.reconnectDelay);
    this.reconnectDelay = Math.min(8000, Math.round(this.reconnectDelay * 1.7));
  }

  private handle(msg: ServerMessage): void {
    switch (msg.type) {
      case 'hello':
        this.levels = msg.levels;
        this.entityTable = msg.entityTable;
        this.control = msg.allowControl;
        for (const w of msg.wanderers) this.wanderers.set(w.id, w);
        this.frame = msg.frame;
        this.pushFeed(msg.recentEvents);
        this.setStatus('live');
        break;

      case 'frame':
        this.frame = msg.frame;
        for (const w of msg.newWanderers) this.wanderers.set(w.id, w);
        if (msg.events.length > 0) this.pushFeed(msg.events);
        if (this.status !== 'live') this.setStatus('live');
        else this.notify();
        break;

      case 'history': {
        const resolve = this.pendingHistory.get(msg.requestId);
        if (resolve !== undefined) {
          this.pendingHistory.delete(msg.requestId);
          resolve(msg.history);
        }
        break;
      }

      case 'awayDigest':
        // Only worth showing if something actually happened and enough time passed.
        if (msg.eventsMissed > 3 && msg.awaySimSec > 600) {
          this.digest = {
            awaySimSec: msg.awaySimSec,
            eventsMissed: msg.eventsMissed,
            highlights: msg.highlights,
          };
          this.notify();
        }
        break;
    }
  }

  private pushFeed(events: LogEvent[]): void {
    for (const e of events) this.feed.push(e);
    if (this.feed.length > FEED_CAP) this.feed = this.feed.slice(-FEED_CAP);
    const last = this.feed[this.feed.length - 1];
    if (last !== undefined) {
      this.send({ type: 'ack', eventId: last.id });
      localStorage.setItem(LAST_EVENT_KEY, String(last.id));
    }
    this.notify();
  }

  private send(msg: ClientMessage): void {
    if (this.socket === null || this.socket.readyState !== WebSocket.OPEN) return;
    this.socket.send(JSON.stringify(msg));
  }

  private setStatus(s: SourceStatus): void {
    this.status = s;
    this.notify();
  }

  private notify(): void {
    for (const fn of this.listeners) fn();
  }

  // --- SimSource ----------------------------------------------------------

  getFrame(): SimFrame | null {
    return this.frame;
  }
  getLevels(): LevelWireInfo[] {
    return this.levels;
  }
  getEntityTable(): EntityWireInfo[] {
    return this.entityTable;
  }
  getWanderer(id: number): WandererWireInfo | undefined {
    return this.wanderers.get(id);
  }
  getAllWanderers(): WandererWireInfo[] {
    return [...this.wanderers.values()];
  }
  getFeed(): LogEvent[] {
    return this.feed;
  }
  takeAwayDigest(): AwayDigest | null {
    const d = this.digest;
    this.digest = null;
    return d;
  }
  allowsControl(): boolean {
    return this.control;
  }

  setInterest(levelIds: string[], pinnedWandererId: number | null): void {
    const same =
      levelIds.length === this.interest.length &&
      levelIds.every((l, i) => l === this.interest[i]) &&
      pinnedWandererId === this.pinned;
    if (same) return;
    this.interest = levelIds;
    this.pinned = pinnedWandererId;
    this.send({ type: 'setInterest', levelIds, pinnedWandererId });
  }

  requestHistory(wandererId: number): Promise<WandererHistory | null> {
    const requestId = this.nextRequestId++;
    return new Promise((resolve) => {
      this.pendingHistory.set(requestId, resolve);
      this.send({ type: 'requestHistory', requestId, wandererId });
      // Do not leave a promise hanging if the socket drops mid-request.
      window.setTimeout(() => {
        if (this.pendingHistory.delete(requestId)) resolve(null);
      }, 4000);
    });
  }

  setSpeed(simScale: number): void {
    this.send({ type: 'control', simScale });
  }
  setPaused(paused: boolean): void {
    this.send({ type: 'control', paused });
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
}
