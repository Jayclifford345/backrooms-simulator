/**
 * The simulation.
 *
 * Pure TypeScript: no DOM, no framework, no `Date.now()`, no `Math.random()`. Time
 * and randomness are injected, which is what makes the run reproducible, the
 * snapshot/resume path trustworthy, and this module importable in bare Node by the
 * authoritative server. A test enforces all of that.
 *
 * Every level simulates at full fidelity every tick. A browser-only build would
 * have needed a cheaper abstraction for off-screen levels plus a calibration
 * harness to prove the abstraction matched — with a dedicated server process there
 * is no need, so switching tabs shows true state with zero drift.
 */
import type { ExitDef, Level } from '../content/schema';
import {
  ARCHETYPE_LIST,
  ENTITY_LIST,
  PLAYABLE_LEVELS,
  contentHash,
  getArchetype,
  getEntity,
  getInfection,
  getItem,
  getLevel,
  getOutpost,
  getPhenomenon,
} from '../content/registry';
import { FAMILY_NAMES, GIVEN_NAMES, HANDLES, subjectTag } from '../content/names';
import type {
  EntityWireInfo,
  LevelDots,
  LevelSummary,
  LevelWireInfo,
  LogEvent,
  RosterEntry,
  SimFrame,
  WandererHistory,
  WandererWireInfo,
} from '../shared/protocol';
import { PROTOCOL_VERSION, packVital, stateOrdinal, threatOrdinal } from '../shared/protocol';
import { Rng, RngStreams, hashString } from './rng';
import { LevelMap } from './map/levelMap';
import { CHUNK_SIZE } from './map/chunk';
import { NarrativeRenderer } from './narrative';
import {
  RingBuffer,
  type LevelRuntime,
  type LogEntry,
  type RunStats,
  type Wanderer,
} from './types';
import { freshVitals, tickVitals } from './systems/vitals';
import { chooseItemToUse, chooseState, stateDuration } from './systems/brain';
import { rollExit } from './systems/exitDiscovery';
import { spawnEntities, tickEntities } from './systems/entityAI';
import { resolveEncounter } from './systems/encounter';
import { startInfection, tickInfections } from './systems/infections';
import { nearestOutpost, placeOutposts, tickOutpost } from './systems/outposts';
import {
  applyEffects,
  hasWorkingLight,
  tickDurability,
  type EffectContext,
} from './systems/effects';

/** Wanderers followed at once. The user's requirement, and the roster size. */
export const MAX_WANDERERS = 10;

/** Per-wanderer log capacity. Bounded so a multi-day run costs flat memory. */
const WANDERER_LOG_CAPACITY = 120;
/** Global chronicle capacity, for the feed and the away digest. */
const CHRONICLE_CAPACITY = 2000;
/** Visited-chunk set cap per level, for coverage. */
const VISITED_CAP = 256;
/** Path history cap. */
const PATH_CAP = 60;

export interface SimConfig {
  seed: number;
  /** Sim seconds per real second. 60 means 1 real second is 1 sim minute. */
  simScale: number;
  /** Wall-clock ms the run started. Injected — the engine never reads a clock. */
  startedAtWallMs: number;
}

export class World {
  readonly config: SimConfig;
  readonly rng: RngStreams;
  readonly narrative = new NarrativeRenderer();

  simSec = 0;
  tickSeq = 0;
  paused = false;

  readonly maps = new Map<string, LevelMap>();
  readonly runtimes = new Map<string, LevelRuntime>();
  readonly wanderers: Wanderer[] = [];
  readonly chronicle = new RingBuffer<LogEvent>(CHRONICLE_CAPACITY);

  readonly stats: RunStats;
  readonly contentHash: string;

  private nextWandererId = 1;
  private nextEntityId = 1;
  private nextEventId = 1;
  private arrivalSequence = 0;

  /** Wire tables, built once — they are static for the life of the run. */
  readonly entityTable: EntityWireInfo[];
  readonly entityIndex = new Map<string, number>();
  readonly levelWire: LevelWireInfo[] = [];
  readonly wandererWire = new Map<number, WandererWireInfo>();

  constructor(config: SimConfig) {
    this.config = config;
    this.rng = new RngStreams(config.seed);
    this.contentHash = contentHash();

    this.stats = {
      runId: `R-${(config.seed >>> 0).toString(36).toUpperCase()}`,
      totalArrivals: 0,
      totalDeaths: 0,
      deepestSortKey: 0,
      deepestLevelId: '0',
      causes: {},
    };

    this.entityTable = ENTITY_LIST.map((def, i) => {
      this.entityIndex.set(def.id, i);
      return {
        defId: def.id,
        name: def.name,
        designation: def.designation,
        glyph: def.glyph,
        color: def.color,
        hostility: def.hostility,
        behaviour: def.behaviour,
        speed: def.speed,
        sourceUrl: def.source.url,
      };
    });

    // Build a map and runtime per authored level. Stubs are never simulated in
    // place — the uncharted policy handles them.
    for (const lvl of PLAYABLE_LEVELS) {
      const seed = hashString(`${config.seed}:level:${lvl.id}`);
      const map = new LevelMap(lvl, seed);
      this.maps.set(lvl.id, map);
      const outpostPos = placeOutposts(lvl, seed, map);
      this.runtimes.set(lvl.id, {
        levelId: lvl.id,
        seed,
        entities: [],
        blackoutFor: 0,
        deathsHere: 0,
        lastSeenSimSec: -1,
        recentEventTimes: [],
        outpostPos,
      });
      this.levelWire.push({
        id: lvl.id,
        displayNumber: lvl.displayNumber,
        name: lvl.name,
        aliases: lvl.aliases,
        status: lvl.status,
        survivalClass: lvl.survivalClass,
        sortKey: lvl.sortKey,
        seed,
        painter: lvl.theme.terrain.painter,
        painterParams: lvl.theme.terrain.params,
        outposts: [...outpostPos.entries()].map(([id, pos]) => {
          const def = getOutpost(id);
          return {
            id,
            name: def.name,
            faction: def.faction,
            hostile: def.hostile,
            x: pos.x,
            y: pos.y,
          };
        }),
      });
    }

    this.refillRoster();
  }

  // -----------------------------------------------------------------------
  // Population
  // -----------------------------------------------------------------------

  /**
   * Keep ten people in the run.
   *
   * "If all characters die, we bring more characters in... if one dies, a new one
   * gets noclipped in at floor zero once again." So arrivals always land on Level 0,
   * which also means the level rail's first row is never empty for long.
   */
  refillRoster(): void {
    const living = this.wanderers.filter((w) => w.alive).length;
    for (let i = living; i < MAX_WANDERERS; i++) this.spawnWanderer();
  }

  private spawnWanderer(): void {
    const rng = this.rng.get('spawn');
    const id = this.nextWandererId++;
    this.arrivalSequence++;

    const arch = rng.pick(ARCHETYPE_LIST);
    const given = rng.pick(GIVEN_NAMES);
    // Roughly one in five goes by a handle. More than that and the roster reads as
    // a game lobby rather than as a list of missing people.
    const surname = rng.chance(0.2) ? `"${rng.pick(HANDLES)}"` : rng.pick(FAMILY_NAMES);
    const name = `${given} ${surname}`;

    const lvl = getLevel('0');
    const map = this.maps.get('0');
    if (map === undefined) throw new Error('level 0 has no map');
    const spot = map.findOpenNear(rng.range(-600, 600), rng.range(-600, 600), rng);

    const w: Wanderer = {
      id,
      tag: subjectTag(this.arrivalSequence),
      name,
      archetypeId: arch.id,
      // Copied, then jittered slightly, so two Scavengers are not identical.
      stats: {
        knowledge: jitter(arch.stats.knowledge, rng),
        composure: jitter(arch.stats.composure, rng),
        grit: jitter(arch.stats.grit, rng),
        stamina: jitter(arch.stats.stamina, rng),
        scavenging: jitter(arch.stats.scavenging, rng),
        stealth: jitter(arch.stats.stealth, rng),
      },
      hue: hashString(`hue:${id}`) % 360,
      levelId: '0',
      x: spot.x,
      y: spot.y,
      prevX: spot.x,
      prevY: spot.y,
      heading: rng.range(0, Math.PI * 2),
      state: 'exploring',
      stateFor: stateDuration('exploring', rng),
      vitals: freshVitals(),
      inventory: [],
      infections: [],
      atOutpostId: null,
      intel: new Set(),
      coverage: 0,
      visited: new Set(),
      threat: 'idle',
      threatBy: null,
      enteredAtSimSec: this.simSec,
      arrivedOnLevelAtSimSec: this.simSec,
      deepestSortKey: 0,
      deepestLevelId: '0',
      path: [{ levelId: '0', atSimSec: this.simSec }],
      log: new RingBuffer<LogEntry>(WANDERER_LOG_CAPACITY),
      uncharted: null,
      alive: true,
      death: null,
      slowFactor: 1,
      slowFor: 0,
    };

    this.wanderers.push(w);
    this.wandererWire.set(id, {
      id,
      tag: w.tag,
      name: w.name,
      archetypeId: arch.id,
      archetypeName: arch.name,
      faction: arch.faction,
      hue: w.hue,
      enteredAtSimSec: this.simSec,
    });

    this.stats.totalArrivals++;
    this.emit(w, 'arrival', 'arrival.first', { who: w.name, level: levelLabel(lvl) });

    // Trim the dead once the list gets long, so a multi-day run does not accumulate
    // wanderers forever. Their chronicle entries survive, which is what the feed and
    // the causes-of-death leaderboard read from.
    if (this.wanderers.length > MAX_WANDERERS * 6) {
      let i = 0;
      while (this.wanderers.length > MAX_WANDERERS * 3 && i < this.wanderers.length) {
        const cand = this.wanderers[i];
        if (cand !== undefined && !cand.alive) {
          this.wandererWire.delete(cand.id);
          this.wanderers.splice(i, 1);
        } else {
          i++;
        }
      }
    }
  }

  // -----------------------------------------------------------------------
  // Tick
  // -----------------------------------------------------------------------

  /**
   * Advance by `dtSimSec`.
   *
   * Safe to call with a large dt — the catch-up path does exactly that — because
   * every probabilistic roll uses `1 - exp(-rate * dt)` rather than `rate * dt`, so
   * outcomes stay sane over a one-hour timestep.
   */
  step(dtSimSec: number): void {
    if (this.paused || dtSimSec <= 0) return;
    this.tickSeq++;
    this.simSec += dtSimSec;

    for (const rt of this.runtimes.values()) {
      if (rt.blackoutFor > 0) rt.blackoutFor = Math.max(0, rt.blackoutFor - dtSimSec);
      // Bound the heat window so it cannot grow.
      const cutoff = this.simSec - 3600;
      if (rt.recentEventTimes.length > 0 && rt.recentEventTimes[0]! < cutoff) {
        rt.recentEventTimes = rt.recentEventTimes.filter((t) => t >= cutoff);
      }
    }

    // Level-scoped phenomena, once per level per tick rather than per wanderer.
    this.tickLevelPhenomena(dtSimSec);

    for (const w of this.wanderers) {
      if (!w.alive) continue;
      if (w.uncharted !== null) {
        this.tickUncharted(w, dtSimSec);
        continue;
      }
      this.tickWanderer(w, dtSimSec);
    }

    // Entities, then contacts. Done per level so a level with nobody on it costs
    // almost nothing.
    for (const lvl of PLAYABLE_LEVELS) {
      const rt = this.runtimes.get(lvl.id);
      const map = this.maps.get(lvl.id);
      if (rt === undefined || map === undefined) continue;

      const here = this.wanderers.filter(
        (w) => w.alive && w.uncharted === null && w.levelId === lvl.id,
      );
      if (here.length === 0) {
        // Nobody here: let the population decay rather than simulating a chase with
        // no participants.
        if (rt.entities.length > 0) rt.entities.length = 0;
        continue;
      }
      rt.lastSeenSimSec = this.simSec;

      const spawnRng = this.rng.get(`spawn:${lvl.id}`);
      spawnEntities(rt, lvl, map, here, dtSimSec, () => this.nextEntityId++, spawnRng);

      const aiRng = this.rng.get(`ai:${lvl.id}`);
      const { contacts } = tickEntities(rt, lvl, map, here, dtSimSec, aiRng);

      // Reset threat, then recompute from live instances, so a wanderer's displayed
      // threat is always the worst thing currently on them.
      for (const w of here) {
        w.threat = 'idle';
        w.threatBy = null;
      }
      for (const inst of rt.entities) {
        if (inst.targetId === null) continue;
        const target = here.find((w) => w.id === inst.targetId);
        if (target === undefined) continue;
        if (rank(inst.threat) > rank(target.threat)) {
          target.threat = inst.threat;
          target.threatBy = inst.id;
        }
      }

      const encRng = this.rng.get(`encounter:${lvl.id}`);
      for (const { instance, wanderer } of contacts) {
        if (!wanderer.alive) continue;
        this.resolveContact(wanderer, instance, lvl, encRng);
      }
    }

    this.refillRoster();
  }

  private tickWanderer(w: Wanderer, dtSimSec: number): void {
    const lvl = getLevel(w.levelId);
    const rt = this.runtimes.get(w.levelId);
    const map = this.maps.get(w.levelId);
    if (rt === undefined || map === undefined) return;
    const rng = this.rng.get(`w:${w.id}`);

    // --- Vitals ----------------------------------------------------------
    const dead = tickVitals(w, lvl, dtSimSec);
    if (dead !== null) {
      this.kill(w, dead, null);
      return;
    }

    // --- Infections ------------------------------------------------------
    for (const ev of tickInfections(w, dtSimSec, rng)) {
      const inf = getInfection(ev.infectionId);
      if (ev.kind === 'started') {
        this.emit(w, 'infection', 'infection.start', { who: w.name, entity: inf.name });
      } else if (ev.kind === 'progressed') {
        this.emit(w, 'infection', 'infection.progress', { who: w.name, stage: ev.stage });
      } else if (ev.kind === 'cured') {
        this.emit(w, 'infection', 'infection.cured', {
          who: w.name,
          item: getItem(ev.usedItem).name,
        });
      } else {
        this.kill(w, ev.cause, ev.becomesEntityId);
        return;
      }
    }
    if (!w.alive) return;

    // --- Equipment -------------------------------------------------------
    for (const failed of tickDurability(w, dtSimSec)) {
      this.emit(w, 'itemUsed', 'phenomenon.entropic-decay', {
        who: w.name,
        item: getItem(failed).name,
      });
    }

    if (w.slowFor > 0) {
      w.slowFor -= dtSimSec;
      if (w.slowFor <= 0) w.slowFactor = 1;
    }

    // --- Decide what to do ------------------------------------------------
    w.stateFor -= dtSimSec;
    const near = nearestOutpost(w, rt);
    if (w.stateFor <= 0 || w.threat !== 'idle') {
      const next = chooseState(
        w,
        {
          level: lvl,
          nearestOutpost: near === null ? null : { def: near.def, dist: near.dist },
          threatened: w.threat === 'hunting' || w.threat === 'aware',
          inContact: w.threat === 'contact',
          blackout: rt.blackoutFor > 0,
        },
        rng,
      );
      if (next !== w.state) {
        w.state = next;
        w.stateFor = stateDuration(next, rng);
      } else {
        w.stateFor = stateDuration(next, rng);
      }
    }

    // --- Use an item ------------------------------------------------------
    const useId = chooseItemToUse(w, rng);
    if (useId !== null) {
      const def = getItem(useId);
      applyEffects(def.effects, w, this.effectCtx(w, rt, rng));
      // Consume it. Liquid Pain is single-use by construction, which is the point.
      const idx = w.inventory.findIndex((e) => e.itemId === useId);
      if (idx >= 0) {
        const entry = w.inventory[idx];
        if (entry !== undefined) {
          entry.count -= 1;
          if (entry.count <= 0) w.inventory.splice(idx, 1);
        }
      }
      this.emit(w, 'itemUsed', useId === 'liquid-pain' ? 'phenomenon.tainted-bottle' : 'itemUsed', {
        who: w.name,
        item: def.name,
      });
      if (w.vitals.health <= 0) {
        this.kill(w, useId === 'liquid-pain' ? 'drank from the wrong bottle' : 'succumbed', null);
        return;
      }
    }

    // --- Move -------------------------------------------------------------
    w.prevX = w.x;
    w.prevY = w.y;
    const moving = w.state === 'exploring' || w.state === 'scavenging' || w.state === 'fleeing';
    if (moving) {
      const speedMul = w.state === 'fleeing' ? 1.8 : w.state === 'scavenging' ? 0.55 : 1;
      const dist =
        lvl.sim.traversalSpeed *
        (dtSimSec / 3600) *
        speedMul *
        w.slowFactor *
        (0.55 + w.vitals.stamina * 0.45) *
        (0.6 + w.stats.stamina * 0.4);
      const pos = { x: w.x, y: w.y, heading: w.heading };
      map.step(pos, dist, rng, (x, y) => this.frontierBias(w, map, x, y));
      w.x = pos.x;
      w.y = pos.y;
      w.heading = pos.heading;

      // Coverage: fraction of a notional local area seen. Feeds exit discovery, so
      // pressing into new ground genuinely pays off.
      const key = map.chunkKeyAt(w.x, w.y);
      if (!w.visited.has(key)) {
        if (w.visited.size >= VISITED_CAP) {
          const first = w.visited.values().next();
          if (!first.done) w.visited.delete(first.value);
        }
        w.visited.add(key);
      }
      w.coverage = Math.min(1, w.visited.size / 28);
    }

    // --- Outposts ---------------------------------------------------------
    for (const ev of tickOutpost(w, rt, rng)) {
      const op = getOutpost(ev.outpostId);
      if (ev.kind === 'arrive') {
        this.emit(w, 'outpost', 'outpost.arrive', { who: w.name, outpost: op.name });
        if (op.services.includes('resupply')) {
          applyEffects(
            [
              { op: 'giveItem', itemId: 'almond-water', count: 3 },
              { op: 'restore', vital: 'hydration', amount: 0.8 },
            ],
            w,
            this.effectCtx(w, rt, rng),
          );
        }
      } else if (ev.kind === 'intel') {
        this.emit(w, 'outpost', 'outpost.intel', { who: w.name, outpost: op.name });
      } else if (ev.kind === 'leave') {
        this.emit(w, 'outpost', 'outpost.leave', { who: w.name, outpost: op.name });
      } else {
        this.emit(w, 'outpost', 'outpost.hostile', { who: w.name, outpost: op.name });
        if (ev.lethal) {
          this.kill(w, `did not leave ${op.name}`, null);
          return;
        }
      }
    }

    // --- Personal phenomena -----------------------------------------------
    this.tickPersonalPhenomena(w, lvl, rt, dtSimSec, rng);
    if (!w.alive || w.uncharted !== null) return;

    // --- Scavenging ------------------------------------------------------
    if (w.state === 'scavenging' && lvl.sim.items.length > 0) {
      const found = rng.weighted(lvl.sim.items, (it) => it.findRate);
      if (found !== null) {
        const pFind =
          1 - Math.exp(-found.findRate * (0.5 + w.stats.scavenging) * (dtSimSec / 3600));
        if (rng.chance(pFind)) {
          const def = getItem(found.defId);
          applyEffects(
            [{ op: 'giveItem', itemId: found.defId, count: 1 }],
            w,
            this.effectCtx(w, rt, rng),
          );
          this.emit(w, 'itemFound', 'itemFound', { who: w.name, item: def.name });
        }
      }
    }

    // --- Exit discovery ---------------------------------------------------
    const exitRng = this.rng.get(`exit:${w.levelId}`);
    const outcome = rollExit(w, lvl, dtSimSec, exitRng);
    if (outcome.kind === 'nearMiss') {
      this.emit(w, 'exitMissed', 'exitMissed', { who: w.name });
    } else if (outcome.kind === 'found' && outcome.exit !== undefined) {
      this.takeExit(w, outcome.exit, outcome.lethal === true);
    }
  }

  /**
   * Bias movement toward ground this wanderer has not covered.
   *
   * Without this a wanderer circles one room indefinitely and the map reads as a
   * screensaver. With it they push outward, which is both what a lost person does
   * and what makes coverage — and therefore exit discovery — actually advance.
   */
  private frontierBias(w: Wanderer, map: LevelMap, x: number, y: number): number {
    const key = map.chunkKeyAt(x, y);
    const unseen = w.visited.has(key) ? 0 : 1;
    // A mild outward pull as well, so they do not oscillate across one border.
    const outward = Math.hypot(x, y) / (CHUNK_SIZE * 40);
    return unseen * 1.2 + Math.min(0.4, outward);
  }

  private effectCtx(w: Wanderer, rt: LevelRuntime, rng: Rng): EffectContext {
    return {
      simSec: this.simSec,
      runtime: rt,
      rng,
      onKill: (cause) => this.kill(w, cause, null),
      onTeleport: (levelId) => this.moveToLevel(w, levelId, null, false),
      onInfect: (infectionId) => {
        const ev = startInfection(w, infectionId);
        if (ev !== null) {
          this.emit(w, 'infection', 'infection.start', {
            who: w.name,
            entity: getInfection(infectionId).name,
          });
        }
      },
    };
  }

  private tickLevelPhenomena(dtSimSec: number): void {
    for (const lvl of PLAYABLE_LEVELS) {
      const rt = this.runtimes.get(lvl.id);
      if (rt === undefined) continue;
      const here = this.wanderers.filter(
        (w) => w.alive && w.uncharted === null && w.levelId === lvl.id,
      );
      if (here.length === 0) continue;
      const rng = this.rng.get(`phen:${lvl.id}`);

      for (const pid of lvl.sim.phenomena) {
        const ph = getPhenomenon(pid);
        if (ph.scope !== 'level') continue;
        const p = 1 - Math.exp(-ph.ratePerSimHour * (dtSimSec / 3600));
        if (!rng.chance(p)) continue;
        // Fires once for everyone present, which is what makes Level 1's blackout
        // and Level 9's fog read as weather rather than as bad luck.
        for (const w of here) {
          applyEffects(ph.effects, w, this.effectCtx(w, rt, rng));
        }
        const first = here[0];
        if (first !== undefined) {
          this.emit(first, 'phenomenon', ph.templateId, {
            who: first.name,
            level: levelLabel(lvl),
          });
        }
      }
    }
  }

  private tickPersonalPhenomena(
    w: Wanderer,
    lvl: Level,
    rt: LevelRuntime,
    dtSimSec: number,
    rng: Rng,
  ): void {
    for (const pid of lvl.sim.phenomena) {
      const ph = getPhenomenon(pid);
      if (ph.scope !== 'personal') continue;
      if (ph.requiresState.length > 0 && !ph.requiresState.includes(w.state)) continue;
      const p = 1 - Math.exp(-ph.ratePerSimHour * (dtSimSec / 3600));
      if (!rng.chance(p)) continue;

      applyEffects(ph.effects, w, this.effectCtx(w, rt, rng));
      this.emit(w, 'phenomenon', ph.templateId, {
        who: w.name,
        level: levelLabel(lvl),
        item: 'their kit',
      });
      if (!w.alive || w.uncharted !== null) return;

      // The looping corridor is the one phenomenon with a mechanical bite beyond
      // its effects: it wipes exploration progress, which is what "the level is
      // infinite" actually means for someone trying to leave it.
      if (pid === 'looping-corridor') {
        w.visited.clear();
        w.coverage = 0;
      }
    }
  }

  private resolveContact(
    w: Wanderer,
    inst: { id: number; defId: string },
    lvl: Level,
    rng: Rng,
  ): void {
    const def = getEntity(inst.defId);
    const rt = this.runtimes.get(lvl.id);
    if (rt === undefined) return;

    // Announce the contact before resolving it, so the log reads in the order a
    // viewer experienced it: the thing arrives, then what happened.
    this.emit(w, 'encounter', `encounter.${def.behaviour}.${def.id}`, {
      who: w.name,
      entity: def.name,
      level: levelLabel(lvl),
    });

    const res = resolveEncounter(w, def, lvl, rng);
    switch (res.kind) {
      case 'ignored':
        break;
      case 'escape':
      case 'nearMiss':
        this.emit(w, 'nearMiss', 'nearMiss', { who: w.name, entity: def.name });
        break;
      case 'tamed':
        this.emit(w, 'encounter', 'tamed', {
          who: w.name,
          entity: def.name,
          item: res.usedItem === null ? 'something' : getItem(res.usedItem).name,
        });
        break;
      case 'itemLoss':
        this.emit(w, 'encounter', 'itemLoss', {
          who: w.name,
          entity: def.name,
          item: res.lostItem === null ? 'something' : getItem(res.lostItem).name,
        });
        break;
      case 'injury':
        this.emit(w, 'encounter', 'injury', { who: w.name, entity: def.name });
        break;
      case 'infection': {
        if (res.infectionId !== null) {
          const ev = startInfection(w, res.infectionId);
          if (ev !== null) {
            this.emit(w, 'infection', 'infection.start', {
              who: w.name,
              entity: getInfection(res.infectionId).name,
            });
          }
        }
        break;
      }
      case 'death':
        this.kill(w, res.cause ?? `killed by ${def.name}`, def.id);
        break;
    }
  }

  // -----------------------------------------------------------------------
  // Level transitions
  // -----------------------------------------------------------------------

  private takeExit(w: Wanderer, exit: ExitDef, lethal: boolean): void {
    const target = getLevel(exit.to);
    this.emit(w, 'exitFound', 'exitFound', { who: w.name, exit: exit.label });

    if (lethal) {
      this.kill(w, exit.lethalCause, null);
      return;
    }

    if (target.status === 'stub') {
      // Off-map. The roster shows them under UNCHARTED with a live silence counter
      // and a working link to the real wiki entry — which is the honest thing to do
      // with a level we have not charted, and turns the limitation into the feature.
      const policy = target.uncharted;
      const rng = this.rng.get(`uncharted:${w.id}`);
      const dwell =
        policy === undefined
          ? 3600
          : rng.range(policy.minDwellMinutes, policy.maxDwellMinutes) * 60;
      w.uncharted = { levelId: target.id, sinceSimSec: this.simSec, dwellSec: dwell };
      w.atOutpostId = null;
      this.emit(w, 'uncharted', 'uncharted.enter', {
        who: w.name,
        exit: exit.label,
        level: levelLabel(target),
      });
      this.noteDepth(w, target);
      return;
    }

    this.moveToLevel(w, target.id, exit, exit.regressive);
  }

  private moveToLevel(
    w: Wanderer,
    levelId: string,
    exit: ExitDef | null,
    regressive: boolean,
  ): void {
    const target = getLevel(levelId);
    if (target.status === 'stub') {
      this.takeExit(
        w,
        {
          to: levelId,
          kind: 'noclip',
          rarity: 1,
          label: exit?.label ?? 'a way through',
          lethalChance: 0,
          lethalCause: 'lost in transit',
          regressive,
        },
        false,
      );
      return;
    }

    const map = this.maps.get(levelId);
    if (map === undefined) return;
    const rng = this.rng.get(`w:${w.id}`);

    w.levelId = levelId;
    const spot = map.findOpenNear(rng.range(-400, 400), rng.range(-400, 400), rng);
    w.x = spot.x;
    w.y = spot.y;
    w.prevX = spot.x;
    w.prevY = spot.y;
    w.arrivedOnLevelAtSimSec = this.simSec;
    w.atOutpostId = null;
    w.threat = 'idle';
    w.threatBy = null;
    // Coverage is per level: arriving somewhere new means knowing nothing again.
    w.visited.clear();
    w.coverage = 0;
    w.state = 'exploring';
    w.stateFor = stateDuration('exploring', rng);

    if (w.path.length >= PATH_CAP) w.path.shift();
    w.path.push({ levelId, atSimSec: this.simSec });

    this.emit(w, 'levelChange', regressive ? 'levelChange.regressive' : 'levelChange', {
      who: w.name,
      exit: exit?.label ?? 'a way through',
      level: levelLabel(target),
    });

    this.noteDepth(w, target);
  }

  /**
   * Record depth milestones, which is where the run's headline stat comes from.
   *
   * Only AUTHORED levels count. Canon numbering is not depth: taking a rare marked
   * door out of Level 1 lands you on Level 998, and counting that as "deepest
   * reached" made the headline stat read "deepest: Level 998" for someone who had
   * never got past Level 1. Uncharted excursions are lateral — off the map, not
   * further down it.
   */
  private noteDepth(w: Wanderer, target: Level): void {
    if (target.status !== 'authored') return;
    const key = target.sortKey ?? 0;
    if (key > w.deepestSortKey) {
      w.deepestSortKey = key;
      w.deepestLevelId = target.id;
    }
    if (key > this.stats.deepestSortKey) {
      this.stats.deepestSortKey = key;
      this.stats.deepestLevelId = target.id;
      this.emit(w, 'milestone', 'milestone.deepest', {
        who: w.name,
        level: levelLabel(target),
      });
    }
    // Reaching Level 10 is the point of the whole run.
    if (target.id === '10') {
      this.emit(w, 'milestone', 'milestone.goal', { who: w.name, level: levelLabel(target) });
    }
  }

  private tickUncharted(w: Wanderer, dtSimSec: number): void {
    const u = w.uncharted;
    if (u === null) return;
    const rng = this.rng.get(`uncharted:${w.id}`);

    // Vitals still tick while off-map, at a reduced rate. Someone lost in Level 22
    // for six sim hours should not come back in perfect condition, and they should
    // not reliably starve either — we do not know what is in there.
    w.vitals.hydration = Math.max(0, w.vitals.hydration - 0.02 * (dtSimSec / 3600));
    w.vitals.sanity = Math.max(0, w.vitals.sanity - 0.015 * (dtSimSec / 3600));

    u.dwellSec -= dtSimSec;
    if (u.dwellSec > 0) return;

    const stub = getLevel(u.levelId);
    const policy = stub.uncharted;
    w.uncharted = null;

    if (policy === undefined || policy.policy === 'deadend' || rng.chance(policy.lostChance)) {
      this.emit(w, 'uncharted', 'uncharted.lost', { who: w.name, level: levelLabel(stub) });
      this.kill(w, `lost in ${levelLabel(stub)}`, null, /* silent */ true);
      return;
    }

    const dest = rng.weighted(policy.resurfaceTo, (r) => r.weight);
    const destId = dest?.to ?? '1';
    const destLevel = getLevel(destId);
    if (destLevel.status === 'stub') {
      // Chained stubs would be a content bug; resurface on Level 1 rather than
      // looping someone through unmapped space forever.
      this.moveToLevel(w, '1', null, true);
    } else {
      this.moveToLevel(w, destId, null, true);
    }
    this.emit(w, 'uncharted', 'uncharted.return', {
      who: w.name,
      level: levelLabel(getLevel(w.levelId)),
    });
  }

  // -----------------------------------------------------------------------
  // Death
  // -----------------------------------------------------------------------

  private kill(w: Wanderer, cause: string, entityDefId: string | null, silent = false): void {
    if (!w.alive) return;
    w.alive = false;
    w.state = 'dead';
    w.uncharted = null;
    w.atOutpostId = null;
    w.death = { atSimSec: this.simSec, levelId: w.levelId, cause, entityDefId };

    this.stats.totalDeaths++;
    this.stats.causes[cause] = (this.stats.causes[cause] ?? 0) + 1;
    const rt = this.runtimes.get(w.levelId);
    if (rt !== undefined) rt.deathsHere++;

    if (!silent) {
      const tpl = cause.includes('water') ? 'death.thirst' : 'death';
      this.emit(w, 'death', tpl, { who: w.name, cause, level: levelLabel(getLevel(w.levelId)) });
    }
  }

  // -----------------------------------------------------------------------
  // Logging
  // -----------------------------------------------------------------------

  private emit(
    w: Wanderer,
    kind: LogEvent['kind'],
    templateId: string,
    slots: Record<string, unknown>,
  ): void {
    const rng = this.rng.get('narrative');
    const { text, severity } = this.narrative.render(templateId, slots, rng);
    const event: LogEvent = {
      id: this.nextEventId++,
      t: this.simSec,
      levelId: w.levelId,
      wandererId: w.id,
      kind,
      severity,
      text,
    };
    w.log.push({
      id: event.id,
      t: event.t,
      levelId: event.levelId,
      kind,
      severity,
      text,
    });
    this.chronicle.push(event);

    const rt = this.runtimes.get(w.levelId);
    if (rt !== undefined) {
      rt.recentEventTimes.push(this.simSec);
      if (rt.recentEventTimes.length > 240) rt.recentEventTimes.shift();
    }
  }

  // -----------------------------------------------------------------------
  // Projection to the wire
  // -----------------------------------------------------------------------

  /**
   * Build a frame.
   *
   * `interestLevels` limits which levels get dot positions — a viewer looking at
   * Level 2 does not need Level 7's entity coordinates ten times a second. Level
   * summaries are always included for all levels, because that is what drives the
   * rail and it has to be live for a viewer to know where to look.
   */
  viewFrame(interestLevels: readonly string[]): SimFrame {
    const summaries: LevelSummary[] = [];
    for (const lvl of PLAYABLE_LEVELS) {
      const rt = this.runtimes.get(lvl.id);
      if (rt === undefined) continue;
      const here = this.wanderers.filter(
        (w) => w.alive && w.uncharted === null && w.levelId === lvl.id,
      );
      const contacts = rt.entities.filter((e) => e.threat === 'contact').length;
      const cutoff = this.simSec - 3600;
      const recent = rt.recentEventTimes.filter((t) => t >= cutoff).length;
      summaries.push({
        levelId: lvl.id,
        wanderers: here.length,
        entities: rt.entities.length,
        contacts,
        heat: Math.min(1, recent / 25),
        deathsHere: rt.deathsHere,
        lastSeenSimSec: rt.lastSeenSimSec,
      });
    }

    const wanted = new Set(interestLevels);
    const dots: LevelDots[] = [];
    for (const levelId of wanted) {
      const rt = this.runtimes.get(levelId);
      if (rt === undefined) continue;
      const here = this.wanderers.filter(
        (w) => w.alive && w.uncharted === null && w.levelId === levelId,
      );

      const wIds: number[] = [];
      const wXy: number[] = [];
      const wPrev: number[] = [];
      const wState: number[] = [];
      const wHealth: number[] = [];
      const wSanity: number[] = [];
      const wThreat: number[] = [];
      const wThreatBy: number[] = [];
      const wLit: boolean[] = [];
      for (const w of here) {
        wIds.push(w.id);
        wXy.push(w.x, w.y);
        wPrev.push(w.prevX, w.prevY);
        wState.push(stateOrdinal(w.state));
        wHealth.push(packVital(w.vitals.health));
        wSanity.push(packVital(w.vitals.sanity));
        wThreat.push(threatOrdinal(w.threat));
        const by = w.threatBy === null ? null : rt.entities.find((e) => e.id === w.threatBy);
        wThreatBy.push(
          by === undefined || by === null ? -1 : (this.entityIndex.get(by.defId) ?? -1),
        );
        wLit.push(hasWorkingLight(w));
      }

      const eIds: number[] = [];
      const eXy: number[] = [];
      const ePrev: number[] = [];
      const eDef: number[] = [];
      const eThreat: number[] = [];
      const eTarget: number[] = [];
      for (const e of rt.entities) {
        eIds.push(e.id);
        eXy.push(e.x, e.y);
        ePrev.push(e.prevX, e.prevY);
        eDef.push(this.entityIndex.get(e.defId) ?? 0);
        eThreat.push(threatOrdinal(e.threat));
        eTarget.push(e.targetId ?? -1);
      }

      dots.push({
        levelId,
        wanderer: {
          ids: wIds,
          xy: wXy,
          prevXy: wPrev,
          state: wState,
          health: wHealth,
          sanity: wSanity,
          threat: wThreat,
          threatBy: wThreatBy,
          lit: wLit,
        },
        entity: {
          ids: eIds,
          xy: eXy,
          prevXy: ePrev,
          defIdx: eDef,
          threat: eThreat,
          targetId: eTarget,
        },
      });
    }

    const roster: RosterEntry[] = this.wanderers
      .filter((w) => w.alive)
      .map((w) => ({
        id: w.id,
        levelId: w.uncharted?.levelId ?? w.levelId,
        state: stateOrdinal(w.uncharted !== null ? 'uncharted' : w.state),
        health: packVital(w.vitals.health),
        sanity: packVital(w.vitals.sanity),
        hydration: packVital(w.vitals.hydration),
        stamina: packVital(w.vitals.stamina),
        threat: threatOrdinal(w.threat),
        threatBy: -1,
        deepestLevelId: w.deepestLevelId,
        enteredAtSimSec: w.enteredAtSimSec,
        silentForSimSec: w.uncharted === null ? 0 : this.simSec - w.uncharted.sinceSimSec,
      }));

    return {
      protocol: PROTOCOL_VERSION,
      tickSeq: this.tickSeq,
      simSec: this.simSec,
      wallMs: this.config.startedAtWallMs + (this.simSec / this.config.simScale) * 1000,
      simScale: this.config.simScale,
      paused: this.paused,
      levels: summaries,
      dots,
      counters: {
        runId: this.stats.runId,
        totalArrivals: this.stats.totalArrivals,
        totalDeaths: this.stats.totalDeaths,
        deepestSortKey: this.stats.deepestSortKey,
        deepestLevelId: this.stats.deepestLevelId,
        causes: { ...this.stats.causes },
        uptimeSimSec: this.simSec,
      },
      roster,
    };
  }

  history(id: number): WandererHistory | null {
    const w = this.wanderers.find((x) => x.id === id);
    const info = this.wandererWire.get(id);
    if (w === undefined || info === undefined) return null;
    return {
      id,
      info,
      log: w.log.toArray().map((e) => ({
        id: e.id,
        t: e.t,
        levelId: e.levelId,
        wandererId: id,
        kind: e.kind as LogEvent['kind'],
        severity: e.severity,
        text: e.text,
      })),
      inventory: w.inventory.map((e) => ({
        itemId: e.itemId,
        name: getItem(e.itemId).name,
        count: e.count,
        broken: e.hoursLeft !== null && e.hoursLeft <= 0,
      })),
      infections: w.infections.map((i) => {
        const def = getInfection(i.infectionId);
        return { infectionId: i.infectionId, name: def.name, stage: i.stage, stages: def.stages };
      }),
      path: [...w.path],
      death: w.death,
    };
  }

  // -----------------------------------------------------------------------
  // Snapshot support
  //
  // Deliberately narrow: the id counters and the wire-info registration are the
  // only internal state a restore needs to touch. Everything else a snapshot
  // carries is public, and everything it omits (chunk caches, entity instances,
  // narrative bags) regenerates.
  // -----------------------------------------------------------------------

  exportNextIds(): { wanderer: number; entity: number; event: number; arrival: number } {
    return {
      wanderer: this.nextWandererId,
      entity: this.nextEntityId,
      event: this.nextEventId,
      arrival: this.arrivalSequence,
    };
  }

  importNextIds(ids: { wanderer: number; entity: number; event: number; arrival: number }): void {
    this.nextWandererId = ids.wanderer;
    this.nextEntityId = ids.entity;
    this.nextEventId = ids.event;
    this.arrivalSequence = ids.arrival;
  }

  /** Rebuild the wire descriptor for a restored wanderer. */
  registerWandererWire(w: Wanderer): void {
    const arch = getArchetype(w.archetypeId);
    this.wandererWire.set(w.id, {
      id: w.id,
      tag: w.tag,
      name: w.name,
      archetypeId: w.archetypeId,
      archetypeName: arch.name,
      faction: arch.faction,
      hue: w.hue,
      enteredAtSimSec: w.enteredAtSimSec,
    });
  }

  eventsSince(eventId: number, limit = 200): LogEvent[] {
    const all = this.chronicle.toArray();
    const fresh = all.filter((e) => e.id > eventId);
    return fresh.slice(Math.max(0, fresh.length - limit));
  }
}

function jitter(base: number, rng: Rng): number {
  return Math.max(0, Math.min(1, base + rng.signedUnit() * 0.08));
}

/** `Level 2 "Abandoned Utility Halls"` — used in log prose. */
function levelLabel(lvl: Level): string {
  return `Level ${lvl.displayNumber}`;
}

function rank(t: string): number {
  return t === 'contact' ? 3 : t === 'hunting' ? 2 : t === 'aware' ? 1 : 0;
}
