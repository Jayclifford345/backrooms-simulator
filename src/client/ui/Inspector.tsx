/**
 * The selected wanderer's file.
 *
 * This is the panel that answers the user's actual request — "click the little dots
 * and see what they've been doing and how they've been getting on, what they've
 * encountered". Everything here is the archive's record of one person.
 *
 * When they die it becomes a CASE CLOSED card rather than emptying out. Losing the
 * panel at the moment the story ends would be exactly the wrong beat.
 */
import { useEffect, useState } from 'react';
import { getLevel } from '../../content/registry';
import { duration, timecode } from '../../engine/narrative';
import type { RosterEntry, WandererHistory } from '../../shared/protocol';
import { unpackVital } from '../../shared/protocol';
import type { SimSource } from '../source/SimSource';
import { ArchetypePortrait, FactionMark, ItemMark } from './marks';
import { Bar } from './Roster';

interface Props {
  source: SimSource;
  wandererId: number | null;
  roster: RosterEntry[];
  simSec: number;
  /** Bumped on every frame; drives the periodic history refresh. */
  tick: number;
}

export function Inspector({ source, wandererId, roster, simSec, tick }: Props): React.JSX.Element {
  const [history, setHistory] = useState<WandererHistory | null>(null);

  // History is fetched on demand rather than streamed — a full log per wanderer in
  // every frame would be most of the bandwidth for data nobody is looking at. It is
  // refreshed periodically while a wanderer is selected so the log keeps growing.
  useEffect(() => {
    if (wandererId === null) {
      setHistory(null);
      return;
    }
    let cancelled = false;
    void source.requestHistory(wandererId).then((h) => {
      if (!cancelled) setHistory(h);
    });
    return () => {
      cancelled = true;
    };
    // Refetch roughly every 20 frames (~2s at 10Hz).
  }, [source, wandererId, Math.floor(tick / 20)]);

  if (wandererId === null) {
    return (
      <section className="inspector" aria-label="Subject">
        <div className="rule">Subject</div>
        <p style={{ fontSize: 11, color: 'var(--ui-dim)', margin: 0, lineHeight: 1.6 }}>
          Click a dot on the map, or a name in the roster, to follow one person&rsquo;s descent.
        </p>
      </section>
    );
  }

  const info = source.getWanderer(wandererId);
  const entry = roster.find((r) => r.id === wandererId);
  const dead = history?.death ?? null;

  return (
    <section className="inspector" aria-label="Subject">
      <div className="rule">Subject</div>

      {/* The portrait anchors the panel, and gives CASE CLOSED something to strike
          through. Filed record, not avatar. */}
      <div className="subject-head">
        {info !== undefined && (
          <div className={`portrait-plate${dead !== null ? ' closed' : ''}`}>
            <ArchetypePortrait archetypeId={info.archetypeId} />
          </div>
        )}
        <div>
          <div className="who-line">
            <span
              className="dotmark"
              style={{ background: `hsl(${info?.hue ?? 200} 45% 62%)`, width: 10, height: 10 }}
              aria-hidden="true"
            />
            <span className="name">
              {info?.tag ?? `#${wandererId}`} {info?.name ?? 'unknown'}
            </span>
          </div>
          <div className="who-sub">{info?.archetypeName ?? '—'}</div>
        </div>
      </div>

      {dead !== null && (
        <div className="case-closed">
          <div className="banner">CASE CLOSED</div>
          <div style={{ fontSize: 11 }}>
            {dead.cause} on Level {getLevel(dead.levelId).displayNumber} at{' '}
            {timecode(dead.atSimSec)}
          </div>
          <div style={{ fontSize: 10, color: 'var(--ui-dim)', marginTop: 3 }}>
            survived {duration(dead.atSimSec - (info?.enteredAtSimSec ?? 0))} · reached Level{' '}
            {getLevel(history?.path[history.path.length - 1]?.levelId ?? '0').displayNumber}
          </div>
        </div>
      )}

      {info !== undefined && (
        <div className="affiliation">
          <FactionMark id={info.faction} size={32} />
          <div>
            <span>Affiliation</span>
            <b>{info.faction}</b>
          </div>
        </div>
      )}

      <div className="kv">
        <span>Entered</span>
        <b>{timecode(info?.enteredAtSimSec ?? 0)}</b>
        <span>Survived</span>
        <b>{duration(simSec - (info?.enteredAtSimSec ?? 0))}</b>
        {entry !== undefined && (
          <>
            <span>Deepest</span>
            <b>Level {getLevel(entry.deepestLevelId).displayNumber}</b>
          </>
        )}
      </div>

      {entry !== undefined && (
        <>
          <div className="rule">Vitals</div>
          <div className="bars" style={{ marginBottom: 10 }}>
            <Bar label="HP" value={unpackVital(entry.health)} />
            <Bar label="SAN" value={unpackVital(entry.sanity)} />
            <Bar label="HYD" value={unpackVital(entry.hydration)} />
            <Bar label="STA" value={unpackVital(entry.stamina)} />
          </div>
        </>
      )}

      {(history?.infections.length ?? 0) > 0 && (
        <>
          <div className="rule">Condition</div>
          <ul style={{ margin: '0 0 10px', padding: 0, listStyle: 'none', fontSize: 11 }}>
            {history?.infections.map((inf) => (
              <li key={inf.infectionId} style={{ color: 'var(--ui-alert)' }}>
                {inf.name} — stage {inf.stage} of {inf.stages}
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="rule">Carrying</div>
      <ul className="inventory">
        {(history?.inventory.length ?? 0) === 0 && (
          <li style={{ color: 'var(--ui-dimmer)' }}>nothing</li>
        )}
        {history?.inventory.map((it) => (
          <li key={it.itemId} style={{ color: it.broken ? 'var(--ui-dimmer)' : 'var(--ui-dim)' }}>
            <ItemMark id={it.itemId} />
            {it.name}
            {it.count > 1 ? ` ×${it.count}` : ''}
            {it.broken ? ' (dead)' : ''}
          </li>
        ))}
      </ul>

      <div className="rule">Route</div>
      <div style={{ fontSize: 10, color: 'var(--ui-dim)', marginBottom: 10, lineHeight: 1.7 }}>
        {(history?.path ?? []).map((p, i) => (
          <span key={`${p.levelId}-${p.atSimSec}`}>
            {i > 0 && <span style={{ color: 'var(--ui-dimmer)' }}> → </span>}L
            {getLevel(p.levelId).displayNumber}
          </span>
        ))}
      </div>

      <div className="rule">Personal log</div>
      <div className="log">
        <ul>
          {(history?.log ?? [])
            .slice()
            .reverse()
            .map((e) => (
              <li key={e.id} className={e.severity}>
                <span className="t">{timecode(e.t)}</span>
                {e.text}
              </li>
            ))}
          {(history?.log.length ?? 0) === 0 && (
            <li style={{ color: 'var(--ui-dimmer)' }}>no entries yet</li>
          )}
        </ul>
      </div>
    </section>
  );
}
