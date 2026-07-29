/**
 * WebSocket fan-out.
 *
 * Every viewer sees the same world. What differs per viewer is only which levels
 * they have asked for dot positions on — sending all eleven levels' entity
 * coordinates to everyone ten times a second would be wasteful for no benefit,
 * since a viewer can only look at one level at a time.
 *
 * Level SUMMARIES always go to everyone, because that is what drives the level rail
 * and it has to be live for a viewer to know where the action is.
 */
import type { WebSocket } from 'ws';
import type { World } from '../engine/world';
import type {
  AwayDigestMessage,
  ClientMessage,
  FrameMessage,
  HelloMessage,
  HistoryMessage,
  LogEvent,
  ServerMessage,
  WandererWireInfo,
} from '../shared/protocol';
import { PROTOCOL_VERSION } from '../shared/protocol';

interface Viewer {
  socket: WebSocket;
  /** Levels this viewer wants dot positions for. */
  interest: string[];
  pinnedWandererId: number | null;
  /** Highest event id this viewer has acknowledged. */
  ackedEventId: number;
  /** Wanderer ids already sent, so `newWanderers` is a true delta. */
  knownWanderers: Set<number>;
}

export class Hub {
  private readonly viewers = new Set<Viewer>();

  constructor(
    private readonly world: World,
    private readonly allowControl: boolean,
  ) {}

  get viewerCount(): number {
    return this.viewers.size;
  }

  attach(socket: WebSocket): void {
    const viewer: Viewer = {
      socket,
      interest: ['0'],
      pinnedWandererId: null,
      ackedEventId: 0,
      knownWanderers: new Set(),
    };
    this.viewers.add(viewer);

    socket.on('message', (raw) => {
      let msg: ClientMessage;
      try {
        msg = JSON.parse(String(raw)) as ClientMessage;
      } catch {
        return;
      }
      this.handle(viewer, msg);
    });

    socket.on('close', () => this.viewers.delete(viewer));
    socket.on('error', () => this.viewers.delete(viewer));

    this.sendHello(viewer);
  }

  private sendHello(viewer: Viewer): void {
    const frame = this.world.viewFrame(viewer.interest);
    const wanderers = [...this.world.wandererWire.values()];
    for (const w of wanderers) viewer.knownWanderers.add(w.id);

    // A tail of the chronicle, so a viewer arriving mid-run has context immediately
    // rather than staring at a map where nothing has happened yet.
    const recent = this.world.eventsSince(0, 60);
    viewer.ackedEventId = recent.length > 0 ? (recent[recent.length - 1] as LogEvent).id : 0;

    const hello: HelloMessage = {
      type: 'hello',
      protocol: PROTOCOL_VERSION,
      runId: this.world.stats.runId,
      contentHash: this.world.contentHash,
      levels: this.world.levelWire,
      entityTable: this.world.entityTable,
      wanderers,
      frame,
      recentEvents: recent,
      allowControl: this.allowControl,
    };
    this.send(viewer, hello);
  }

  private handle(viewer: Viewer, msg: ClientMessage): void {
    switch (msg.type) {
      case 'setInterest':
        // Cap it: a viewer can only look at so many levels, and an unbounded list
        // would let one client ask for everything.
        viewer.interest = msg.levelIds.slice(0, 3);
        viewer.pinnedWandererId = msg.pinnedWandererId;
        break;

      case 'requestHistory': {
        const reply: HistoryMessage = {
          type: 'history',
          requestId: msg.requestId,
          history: this.world.history(msg.wandererId),
        };
        this.send(viewer, reply);
        break;
      }

      case 'ack':
        viewer.ackedEventId = Math.max(viewer.ackedEventId, msg.eventId);
        break;

      case 'resume': {
        // The away digest. Built from the chronicle since this browser's last-seen
        // event id, which it keeps in localStorage. This is the thing that makes
        // someone come back: an answer to "what happened while I was gone".
        const missed = this.world.eventsSince(msg.lastEventId, 2000);
        const highlights = missed
          .filter((e) => e.severity === 'critical' || e.severity === 'major')
          .slice(-12);
        const digest: AwayDigestMessage = {
          type: 'awayDigest',
          sinceEventId: msg.lastEventId,
          awaySimSec: Math.max(
            0,
            ((Date.now() - msg.lastSeenWallMs) / 1000) * this.world.config.simScale,
          ),
          highlights,
          eventsMissed: missed.length,
        };
        this.send(viewer, digest);
        viewer.ackedEventId = Math.max(viewer.ackedEventId, msg.lastEventId);
        break;
      }

      case 'control': {
        // Shared world: this changes it for EVERYONE. Gated, and the UI says so.
        if (!this.allowControl) break;
        if (msg.simScale !== undefined) {
          this.world.config.simScale = Math.max(1, Math.min(600, msg.simScale));
        }
        if (msg.paused !== undefined) this.world.paused = msg.paused;
        break;
      }
    }
  }

  /** Called once per tick. */
  broadcast(): void {
    if (this.viewers.size === 0) return;

    for (const viewer of this.viewers) {
      if (viewer.socket.readyState !== 1 /* OPEN */) continue;

      // Back-pressure: if a viewer is not keeping up, skip this frame rather than
      // queueing megabytes. Dropping a frame is invisible — the next one is 100ms
      // away and carries full state.
      if (viewer.socket.bufferedAmount > 1_000_000) continue;

      const interest = this.effectiveInterest(viewer);
      const frame = this.world.viewFrame(interest);

      const newWanderers: WandererWireInfo[] = [];
      for (const [id, info] of this.world.wandererWire) {
        if (!viewer.knownWanderers.has(id)) {
          viewer.knownWanderers.add(id);
          newWanderers.push(info);
        }
      }

      const events = this.world.eventsSince(viewer.ackedEventId, 120);
      if (events.length > 0) {
        viewer.ackedEventId = (events[events.length - 1] as LogEvent).id;
      }

      const msg: FrameMessage = { type: 'frame', frame, newWanderers, events };
      this.send(viewer, msg);
    }
  }

  /**
   * A pinned wanderer's level is always included, even if the viewer is looking
   * elsewhere — that is what lets the UI follow someone across a level change
   * without a round trip.
   */
  private effectiveInterest(viewer: Viewer): string[] {
    const set = new Set(viewer.interest);
    if (viewer.pinnedWandererId !== null) {
      const w = this.world.wanderers.find((x) => x.id === viewer.pinnedWandererId);
      if (w !== undefined && w.uncharted === null) set.add(w.levelId);
    }
    return [...set];
  }

  private send(viewer: Viewer, msg: ServerMessage): void {
    try {
      viewer.socket.send(JSON.stringify(msg));
    } catch {
      this.viewers.delete(viewer);
    }
  }
}
