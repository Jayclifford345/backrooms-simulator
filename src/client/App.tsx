/**
 * The shell.
 *
 * Wires the source, the store, the renderer and the panels together, and owns the two
 * behaviours that make this worth leaving open on a second monitor:
 *
 *   FOLLOW ACROSS LEVELS. A selected wanderer who takes an exit drags the view with
 *   them, so you do not lose the person you were watching at the exact moment
 *   something happens to them.
 *
 *   AUTO-DIRECTOR. After 45 seconds of no interaction, cut to whichever level has the
 *   most going on. Without it a viewer stares at an empty Level 0 while somebody dies
 *   three levels down.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import './styles/app.css';
import { RemoteSimSource } from './source/RemoteSimSource';
import type { AwayDigest } from './source/SimSource';
import { store } from './state/store';
import { useSimTick, useStatus, useView } from './ui/hooks';
import { ContextStrip, LevelRail } from './ui/LevelRail';
import { MapStage } from './ui/MapStage';
import { Roster } from './ui/Roster';
import { Inspector } from './ui/Inspector';
import {
  AwayDigestCard,
  Credits,
  EntityLegend,
  FieldPlate,
  IntroOverlay,
  LorePanel,
  RunArchive,
  TransmissionFeed,
} from './ui/panels';
import { WORDMARK_PATH } from './render/glyphs';
import { themeFor } from './render/themes';
import { duration } from '../engine/narrative';

/** Idle time before the auto-director takes over. */
const DIRECTOR_IDLE_MS = 45_000;
/** How long a manual interaction suppresses it. */
const DIRECTOR_PAUSE_MS = 180_000;
/** Minimum dwell on a level before it may cut again. */
const DIRECTOR_MIN_DWELL_MS = 25_000;

function wsUrl(): string {
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${location.host}/ws`;
}

export function App(): React.JSX.Element {
  const source = useMemo(() => new RemoteSimSource(wsUrl()), []);
  const tick = useSimTick(source);
  const status = useStatus(source);
  const view = useView();

  const [digest, setDigest] = useState<AwayDigest | null>(null);
  const [showCredits, setShowCredits] = useState(false);
  // Which creature's field plate is open, as an entity-table index. Transient, and
  // nobody else needs it, so it stays out of the view store. Mirrored into a ref so
  // the once-mounted key handler can read it without going stale.
  const [plateDefIdx, setPlateDefIdx] = useState<number | null>(null);
  // Counter, not a flag: every bump is one request to re-frame, and the renderer
  // notices the change without the host having to reset anything.
  const [refitSeq, setRefitSeq] = useState(0);
  const plateRef = useRef<number | null>(null);
  const showPlate = (defIdx: number | null): void => {
    plateRef.current = defIdx;
    setPlateDefIdx(defIdx);
  };
  const lastInteractionRef = useRef(0);
  const lastCutRef = useRef(0);

  const frame = source.getFrame();
  const levels = source.getLevels();
  const theme = themeFor(view.activeLevelId);

  // Pull the away digest out of the source when it arrives.
  useEffect(() => {
    const d = source.takeAwayDigest();
    if (d !== null) setDigest(d);
  }, [source, tick]);

  // Tell the server which levels we need dot positions for.
  useEffect(() => {
    source.setInterest([view.activeLevelId], view.selectedWandererId);
  }, [source, view.activeLevelId, view.selectedWandererId]);

  /**
   * Follow a selected wanderer across level changes.
   *
   * Edge-triggered on two events — you picked a new subject, or the subject took an
   * exit — and silent otherwise. Written as an invariant instead (`activeLevelId`
   * must always equal the subject's level) it fought the viewer: clicking another
   * level in the rail while anybody was selected was undone by the very next tick,
   * so the rail looked broken and the only escape was to deselect first.
   */
  const followedRef = useRef<{ wandererId: number; levelId: string } | null>(null);
  useEffect(() => {
    if (view.selectedWandererId === null || frame === null) {
      followedRef.current = null;
      return;
    }
    const entry = frame.roster.find((r) => r.id === view.selectedWandererId);
    if (entry === undefined) return;
    // Someone off-map in an uncharted level has no level to show, so stay put — and
    // leave the last known level recorded, so wherever they resurface reads as a move.
    if (entry.silentForSimSec > 0) return;

    const prev = followedRef.current;
    const isNewSubject = prev === null || prev.wandererId !== view.selectedWandererId;
    const subjectChangedLevel = prev !== null && prev.levelId !== entry.levelId;
    followedRef.current = { wandererId: view.selectedWandererId, levelId: entry.levelId };

    if (!view.followAcrossLevels) return;
    // Neither event fired, so the level on screen is the viewer's own choice. Respect it.
    if (!isNewSubject && !subjectChangedLevel) return;
    if (entry.levelId !== view.activeLevelId) {
      store.set({ activeLevelId: entry.levelId });
    }
  }, [frame?.tickSeq, view.followAcrossLevels, view.selectedWandererId, view.activeLevelId]);

  // The auto-director.
  useEffect(() => {
    if (!view.autoDirector || frame === null) return;
    const now = performance.now();
    if (now - lastInteractionRef.current < DIRECTOR_PAUSE_MS) return;
    if (now - lastCutRef.current < DIRECTOR_MIN_DWELL_MS) return;
    if (lastInteractionRef.current !== 0 && now - lastInteractionRef.current < DIRECTOR_IDLE_MS)
      return;

    let best: { id: string; score: number } | null = null;
    for (const s of frame.levels) {
      // Weighted toward things that are actually happening to someone right now.
      const score =
        s.contacts * 12 +
        s.heat * 6 +
        s.wanderers * 2 +
        // Anti-stickiness: prefer to move on rather than sit on one level forever.
        (s.levelId === view.activeLevelId ? -8 : 0);
      if (best === null || score > best.score) best = { id: s.levelId, score };
    }
    if (best !== null && best.id !== view.activeLevelId && best.score > 2) {
      lastCutRef.current = now;
      store.set({ activeLevelId: best.id, selectedWandererId: null, cameraMode: 'auto' });
    }
  }, [frame?.tickSeq, view.autoDirector, view.activeLevelId]);

  const noteInteraction = (): void => {
    lastInteractionRef.current = performance.now();
  };

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === 'd') {
        noteInteraction();
        store.set({ autoDirector: !store.get().autoDirector });
      } else if (e.key === 'c' && store.get().selectedWandererId !== null) {
        noteInteraction();
        store.set({ cameraMode: store.get().cameraMode === 'follow' ? 'auto' : 'follow' });
      } else if (e.key === 'Escape') {
        noteInteraction();
        // Peel one layer at a time: an open field plate first, then the selection.
        if (plateRef.current !== null) showPlate(null);
        else store.set({ selectedWandererId: null, cameraMode: 'auto' });
      } else if (e.key === '?') {
        store.set({ introSeen: false });
      } else if (/^[0-9]$/.test(e.key)) {
        noteInteraction();
        store.set({ activeLevelId: e.key, selectedWandererId: null });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const summary = frame?.levels.find((l) => l.levelId === view.activeLevelId);
  const dots = frame?.dots.find((d) => d.levelId === view.activeLevelId) ?? null;
  const plateDef = plateDefIdx === null ? undefined : source.getEntityTable()[plateDefIdx];

  const hostState = useMemo(
    () => ({
      activeLevelId: view.activeLevelId,
      selectedWandererId: view.selectedWandererId,
      cameraMode: view.cameraMode,
      reducedMotion: view.reducedMotion,
      refitSeq,
    }),
    [view.activeLevelId, view.selectedWandererId, view.cameraMode, view.reducedMotion, refitSeq],
  );

  return (
    <div className="shell" style={{ ['--lv-accent' as string]: theme.palette.accent }}>
      <header className="header">
        <span className="wordmark">
          <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
            <path d={WORDMARK_PATH.display} fill="currentColor" fillRule="evenodd" />
          </svg>
          M.E.G. Archive Terminal
        </span>
        <span>Feed {theme.displayNumber.padStart(2, '0')}</span>
        <span>Uptime {duration(frame?.simSec ?? 0)}</span>
        <span>Run {frame?.counters.runId ?? '—'}</span>
        <span className="spacer" />
        {status !== 'live' && (
          <span style={{ color: 'var(--ui-warn)' }}>
            {status === 'reconnecting' ? 'signal lost — reacquiring' : 'acquiring signal'}
          </span>
        )}
        {source.allowsControl() && frame !== null && (
          <>
            <span title="Speed is a server setting: changing it changes the world for every viewer.">
              {frame.simScale}×
            </span>
            <button type="button" onClick={() => source.setSpeed(Math.max(1, frame.simScale / 4))}>
              −
            </button>
            <button
              type="button"
              onClick={() => source.setSpeed(Math.min(600, frame.simScale * 4))}
            >
              +
            </button>
            <button
              type="button"
              aria-pressed={frame.paused}
              onClick={() => source.setPaused(!frame.paused)}
            >
              {frame.paused ? 'Resume' : 'Pause'}
            </button>
          </>
        )}
        <button type="button" onClick={() => setShowCredits(true)}>
          About
        </button>
        <span className="rec">● REC</span>
      </header>

      <div className="body" onPointerDown={noteInteraction} onWheel={noteInteraction}>
        <LevelRail
          levels={levels}
          summaries={frame?.levels ?? []}
          activeLevelId={view.activeLevelId}
          onSelect={(id) => {
            noteInteraction();
            store.set({ activeLevelId: id, cameraMode: 'auto' });
          }}
        />

        <div className="center">
          <MapStage
            source={source}
            hostState={hostState}
            onPickWanderer={(id) => {
              noteInteraction();
              store.set({ selectedWandererId: id, cameraMode: 'follow' });
            }}
            onPickEntity={(defIdx) => {
              noteInteraction();
              showPlate(defIdx);
            }}
            onManualPan={() => {
              noteInteraction();
              store.set({ cameraMode: 'free' });
            }}
          />

          <div className="map-controls">
            <button
              type="button"
              aria-pressed={view.cameraMode === 'auto'}
              onClick={() => {
                noteInteraction();
                // Also drops a hand-set zoom: this is the one control whose whole
                // promise is that everything ends up in frame.
                setRefitSeq((n) => n + 1);
                store.set({ cameraMode: 'auto' });
              }}
            >
              ⤢ Frame all
            </button>
            <button
              type="button"
              aria-pressed={view.cameraMode === 'follow'}
              disabled={view.selectedWandererId === null}
              onClick={() => {
                noteInteraction();
                store.set({ cameraMode: 'follow' });
              }}
            >
              ⊙ Follow
            </button>
            <button
              type="button"
              aria-pressed={view.autoDirector}
              onClick={() => {
                noteInteraction();
                store.set({ autoDirector: !view.autoDirector });
              }}
              title="After 45s idle, cut to wherever the action is"
            >
              Auto-director
            </button>
            <button
              type="button"
              aria-pressed={view.followAcrossLevels}
              onClick={() => store.set({ followAcrossLevels: !view.followAcrossLevels })}
              title="Switch level automatically when the person you are following moves"
            >
              Stay with subject
            </button>
            <span className="spacer" />
            <span>{view.cameraMode}</span>
          </div>

          <ContextStrip levelId={view.activeLevelId} summary={summary} />
          <LorePanel levelId={view.activeLevelId} />
        </div>

        {/*
          The inspector moves ABOVE the roster once somebody is selected.
          Ten roster rows plus the uncharted group is taller than the panel, so with a
          fixed order the subject's file sat below the fold — clicking a dot appeared to
          do nothing at all, which broke the single most important interaction in the
          app. Promoting it on selection means the file is the first thing you see, and
          the roster stays on top the rest of the time where it belongs.
        */}
        <aside className="side">
          {view.selectedWandererId !== null && (
            <Inspector
              source={source}
              wandererId={view.selectedWandererId}
              roster={frame?.roster ?? []}
              simSec={frame?.simSec ?? 0}
              tick={tick}
            />
          )}
          <Roster
            roster={frame?.roster ?? []}
            simSec={frame?.simSec ?? 0}
            info={(id) => source.getWanderer(id)}
            selectedId={view.selectedWandererId}
            onSelect={(id) => {
              noteInteraction();
              store.set({ selectedWandererId: id, cameraMode: 'follow' });
            }}
          />
          {view.selectedWandererId === null && (
            <Inspector
              source={source}
              wandererId={null}
              roster={frame?.roster ?? []}
              simSec={frame?.simSec ?? 0}
              tick={tick}
            />
          )}
          <EntityLegend table={source.getEntityTable()} dots={dots} levelId={view.activeLevelId} />
          {frame !== null && <RunArchive counters={frame.counters} simSec={frame.simSec} />}
        </aside>
      </div>

      <TransmissionFeed
        feed={source.getFeed()}
        onJump={(levelId, wandererId) => {
          noteInteraction();
          store.set({ activeLevelId: levelId, selectedWandererId: wandererId });
        }}
      />

      {plateDef !== undefined && (
        <FieldPlate def={plateDef} levelId={view.activeLevelId} onClose={() => showPlate(null)} />
      )}
      {!view.introSeen && frame !== null && (
        <IntroOverlay onDone={() => store.set({ introSeen: true })} />
      )}
      {digest !== null && <AwayDigestCard digest={digest} onDismiss={() => setDigest(null)} />}
      {showCredits && <Credits onClose={() => setShowCredits(false)} />}
    </div>
  );
}
