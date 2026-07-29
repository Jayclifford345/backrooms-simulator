/**
 * The remaining side panels and overlays.
 *
 * Grouped in one file because each is small and they share a register: the lore
 * panel, the entity legend, the run archive, the transmission feed, the intro, and
 * the away digest.
 */
import { useState } from 'react';
import { getLevel } from '../../content/registry';
import { duration, timecode } from '../../engine/narrative';
import type { EntityWireInfo, LevelDots, LogEvent, RunCounters } from '../../shared/protocol';
import { BEHAVIOURS, type Behaviour } from '../../shared/types';
import {
  ENTITY_BLURB,
  ENTITY_FIGURE,
  ENTITY_PATH,
  FIGURE_BACK_COLOR,
  SHAPE_FAMILY,
} from '../render/glyphs';
import { markColorOn, themeFor } from '../render/themes';
import type { AwayDigest } from '../source/SimSource';

// ---------------------------------------------------------------------- lore

/**
 * The canon description, and the link out.
 *
 * Placed directly under the map rather than in a side panel: it is a caption to the
 * image, and reading a level's description while looking at the level it describes is
 * the whole point. Serif prose against the mono chrome — human record versus machine
 * readout.
 *
 * The attribution line and the source link are not optional decoration. The lore is
 * our own paraphrase of CC BY-SA 3.0 material, and naming the original authors is
 * what the licence requires.
 */
export function LorePanel({ levelId }: { levelId: string }): React.JSX.Element {
  const lvl = getLevel(levelId);
  return (
    <div className="lore">
      <div className="lead">
        <p>{lvl.lore.summary}</p>
        {lvl.lore.sensory.length > 0 && (
          <ul className="sensory">
            {lvl.lore.sensory.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        )}
      </div>
      <div className="attrib">
        <span>
          &ldquo;{lvl.source.title}&rdquo; by {lvl.source.authors.join(', ')} · CC BY-SA 3.0
        </span>
        <a href={lvl.source.url} target="_blank" rel="noopener noreferrer">
          Read the source entry ↗
        </a>
      </div>
    </div>
  );
}

// -------------------------------------------------------------------- legend

/**
 * The entity legend.
 *
 * Grouped by behaviour class rather than listed flat, because grouping is what teaches
 * the shape families — that every chaser has one apex pointing up, that every passive
 * is round — and a flat list of twenty-one rows never will. Within a group, whatever is
 * present on this level sorts first and absent types are dimmed.
 *
 * Shape is drawn from the same path data the canvas uses, and tinted with the same
 * level-contrast adjustment, so the legend and the map cannot disagree. Every row keeps
 * its link to that entity's wiki entry: that is how a viewer ends up learning the
 * Backrooms rather than just watching dots, and it is a licence obligation rather than
 * decoration.
 */
export function EntityLegend({
  table,
  dots,
  levelId,
}: {
  table: EntityWireInfo[];
  dots: LevelDots | null;
  levelId: string;
}): React.JSX.Element {
  const [plateFor, setPlateFor] = useState<string | null>(null);
  const theme = themeFor(levelId);

  const counts = new Map<number, number>();
  if (dots !== null) {
    for (const idx of dots.entity.defIdx) counts.set(idx, (counts.get(idx) ?? 0) + 1);
  }

  const rows = table.map((def, idx) => ({ def, count: counts.get(idx) ?? 0 }));
  const groups = BEHAVIOURS.map((behaviour) => ({
    behaviour,
    members: rows
      .filter((r) => r.def.behaviour === behaviour)
      .sort((a, b) => b.count - a.count || b.def.hostility - a.def.hostility),
  })).filter((g) => g.members.length > 0);

  const plated = table.find((d) => d.defId === plateFor);

  return (
    <section aria-label="Entities">
      <div className="rule">Entities</div>
      {groups.map(({ behaviour, members }) => (
        <div className="legend-group" key={behaviour}>
          <div className="legend-class">
            <b>{behaviour}</b>
            <span>{SHAPE_FAMILY[behaviour as Behaviour]}</span>
          </div>
          <div className="legend">
            {members.map(({ def, count }) => (
              <div key={def.defId} className={`legend-row${count === 0 ? ' absent' : ''}`}>
                <button
                  type="button"
                  className="legend-name"
                  onClick={() => setPlateFor(def.defId)}
                  title={`${def.designation ?? def.name} — open field plate`}
                >
                  <svg width="12" height="12" viewBox="-7 -7 14 14" aria-hidden="true">
                    <path
                      d={ENTITY_PATH[def.glyph]}
                      fill={markColorOn(theme, def.color)}
                      fillRule="evenodd"
                    />
                  </svg>
                  {def.name}
                </button>
                <a
                  className="legend-src"
                  href={def.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`${def.name} on the Backrooms Wiki`}
                >
                  ↗
                </a>
                {count > 0 && <span className="count">{count}</span>}
              </div>
            ))}
          </div>
        </div>
      ))}
      {plated !== undefined && (
        <FieldPlate def={plated} levelId={levelId} onClose={() => setPlateFor(null)} />
      )}
    </section>
  );
}

/**
 * A creature's field plate.
 *
 * The map mark is a handful of pixels under a fog composite, so it cannot be a
 * likeness — it can only be an unambiguous silhouette. The likeness lives here
 * instead, at the size where it can actually work, which is what lets the mark stay
 * ruthlessly simple without the viewer ever wondering what the thing looks like.
 *
 * Three layers, in order: a dim back layer for ground or water, the creature in its own
 * colour, then a detail layer in the panel background knocked back out of the figure.
 * Nonzero fill here, unlike the marks — these are figures, and the detail layer does
 * the knock-out work instead of a fill rule.
 *
 * Reached two ways, and deliberately the same panel from both: a name in the legend,
 * or the creature itself on the map.
 */
export function FieldPlate({
  def,
  levelId,
  onClose,
}: {
  def: EntityWireInfo;
  levelId: string;
  onClose: () => void;
}): React.JSX.Element {
  const fig = ENTITY_FIGURE[def.glyph];
  const theme = themeFor(levelId);
  const mark = markColorOn(theme, def.color);

  return (
    <div className="overlay" onClick={onClose} role="presentation">
      <div className="card plate" onClick={(e) => e.stopPropagation()} role="presentation">
        <h2>
          {def.name}
          {def.designation !== null && <span className="desig"> · {def.designation}</span>}
        </h2>

        <div className="plate-body">
          <svg className="plate-figure" viewBox="0 0 64 64" aria-hidden="true">
            <path d={fig.back} fill={FIGURE_BACK_COLOR} />
            <path d={fig.main} fill={def.color} />
            <path d={fig.detail} fill="var(--ui-panel)" />
          </svg>

          <div className="plate-facts">
            <p>{ENTITY_BLURB[def.glyph]}</p>
            <div className="kv">
              <span>Class</span>
              <b>
                {def.behaviour} — {SHAPE_FAMILY[def.behaviour as Behaviour]}
              </b>
              <span>Hostility</span>
              <b>{def.hostility} of 10</b>
              <span>Speed</span>
              <b>{def.speed === 'veryfast' ? 'very fast' : def.speed}</b>
            </div>
          </div>
        </div>

        <div className="plate-mark">
          <svg width="12" height="12" viewBox="-7 -7 14 14" aria-hidden="true">
            <path d={ENTITY_PATH[def.glyph]} fill={mark} fillRule="evenodd" />
          </svg>
          <span>
            How it appears on the map. The mark is a silhouette read at twelve pixels under the
            level&rsquo;s darkness, not a likeness — the likeness is the plate above.
          </span>
        </div>

        <div className="actions">
          <a href={def.sourceUrl} target="_blank" rel="noopener noreferrer">
            Read the source entry ↗
          </a>
          <button type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------- archive

export function RunArchive({
  counters,
  simSec,
}: {
  counters: RunCounters;
  simSec: number;
}): React.JSX.Element {
  const causes = Object.entries(counters.causes).sort((a, b) => b[1] - a[1]);
  const total = counters.totalDeaths || 1;

  return (
    <section aria-label="Archive" className="hide-mobile">
      <div className="rule">Archive</div>
      <div className="kv">
        <span>Run</span>
        <b>{counters.runId}</b>
        <span>Elapsed</span>
        <b>{duration(simSec)}</b>
        <span>Arrivals</span>
        <b>{counters.totalArrivals}</b>
        <span>Deaths</span>
        <b>{counters.totalDeaths}</b>
        <span>Deepest ever</span>
        <b>Level {getLevel(counters.deepestLevelId).displayNumber}</b>
      </div>
      {causes.length > 0 && (
        <>
          <div className="rule">Ends</div>
          <div style={{ fontSize: 10, color: 'var(--ui-dim)', lineHeight: 1.7 }}>
            {causes.slice(0, 6).map(([cause, n]) => (
              <div key={cause} style={{ display: 'flex', gap: 8 }}>
                <span style={{ color: 'var(--ui-text)', minWidth: 30 }}>
                  {Math.round((n / total) * 100)}%
                </span>
                <span>{cause}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------- feed

/**
 * The transmission feed.
 *
 * Collapsed to one line by default, because a cold visitor should not be reading two
 * logs at once. Expanded it becomes the running commentary for the whole run.
 */
export function TransmissionFeed({
  feed,
  onJump,
}: {
  feed: LogEvent[];
  onJump: (levelId: string, wandererId: number | null) => void;
}): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const notable = feed.filter((e) => e.severity !== 'flavour');
  const latest = notable[notable.length - 1];

  return (
    <>
      {open && (
        <div className="feed-console" role="log" aria-live="polite" aria-label="Transmission log">
          {notable
            .slice()
            .reverse()
            .slice(0, 120)
            .map((e) => (
              <div key={e.id} className={e.severity} style={{ display: 'flex', gap: 8 }}>
                <span style={{ color: 'var(--ui-dimmer)' }}>{timecode(e.t)}</span>
                <button
                  type="button"
                  onClick={() => onJump(e.levelId, e.wandererId)}
                  style={{
                    border: 0,
                    padding: 0,
                    color: 'var(--ui-dimmer)',
                    textTransform: 'none',
                    letterSpacing: 'normal',
                    fontSize: 11,
                    minWidth: 30,
                    textAlign: 'left',
                  }}
                >
                  L{getLevel(e.levelId).displayNumber}
                </button>
                <span
                  className={e.severity}
                  style={{
                    color:
                      e.severity === 'critical'
                        ? 'var(--ui-alert)'
                        : e.severity === 'major'
                          ? 'var(--ui-text)'
                          : 'var(--ui-dim)',
                  }}
                >
                  {e.text}
                </span>
              </div>
            ))}
        </div>
      )}
      <div className="feed">
        <span className="tag">TRANSMISSION</span>
        <span className="line">
          {latest === undefined ? (
            'standing by'
          ) : (
            <>
              <span style={{ color: 'var(--ui-dimmer)' }}>{timecode(latest.t)} </span>L
              {getLevel(latest.levelId).displayNumber} · {latest.text}
            </>
          )}
        </span>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}>
          {open ? 'Close ▾' : 'Log ▴'}
        </button>
      </div>
    </>
  );
}

// -------------------------------------------------------------------- intro

/**
 * First-visit orientation.
 *
 * Three short beats over a LIVE, still-moving map with the chrome dimmed — never a
 * modal wall of text, because the thing being explained should be visibly happening
 * behind the explanation.
 */
export function IntroOverlay({ onDone }: { onDone: () => void }): React.JSX.Element {
  const [beat, setBeat] = useState(0);
  const beats = [
    {
      title: 'M.E.G. Archive — Observation Feed',
      body: 'Ten people are lost in the Backrooms. They are trying to reach Level 10. Most of them will not.',
    },
    {
      title: 'Reading the map',
      body: 'Pale dots with names are wanderers. Coloured shapes are entities — a triangle hunts, a diamond ambushes, an eye watches. When something is closing on someone, an arrow appears on them and the ring around them starts to pulse faster.',
    },
    {
      title: 'Following someone',
      body: 'Click a dot to open that person’s file: their vitals, what they are carrying, and everything they have written down. Click a level on the left to see who is down there. Every level and creature links to the wiki entry it came from.',
    },
  ];
  const current = beats[Math.min(beat, beats.length - 1)];

  return (
    <div className="overlay" style={{ background: 'rgba(14,16,15,0.45)' }}>
      <div className="card">
        <h2>{current?.title}</h2>
        <p>{current?.body}</p>
        <div className="actions">
          <button type="button" onClick={onDone}>
            Skip
          </button>
          <button
            type="button"
            onClick={() => (beat >= beats.length - 1 ? onDone() : setBeat(beat + 1))}
          >
            {beat >= beats.length - 1 ? 'Start watching' : `Next  ${beat + 1}/${beats.length}`}
          </button>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------- away digest

/**
 * "While you were away".
 *
 * The server keeps running with every tab closed, so a returning viewer needs to know
 * what they missed. This card is the answer, and it is the thing that makes someone
 * come back a second time.
 */
export function AwayDigestCard({
  digest,
  onDismiss,
}: {
  digest: AwayDigest;
  onDismiss: () => void;
}): React.JSX.Element {
  const MARK: Record<string, string> = {
    death: '✕',
    levelChange: '↓',
    milestone: '★',
    uncharted: '?',
    outpost: '⌂',
    infection: '!',
  };
  return (
    <div className="overlay">
      <div className="card">
        <h2>While you were away — {duration(digest.awaySimSec)} of sim time</h2>
        <ul className="digest-list">
          {digest.highlights.slice(-8).map((e) => (
            <li key={e.id}>
              <span className="mark">{MARK[e.kind] ?? '·'}</span>
              <span>
                {e.text}{' '}
                <span style={{ color: 'var(--ui-dimmer)' }}>
                  (L{getLevel(e.levelId).displayNumber})
                </span>
              </span>
            </li>
          ))}
        </ul>
        <div className="footer-note">{digest.eventsMissed} events logged while you were gone.</div>
        <div className="actions">
          <button type="button" onClick={onDismiss}>
            Resume watching
          </button>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------- credits

/**
 * Attribution.
 *
 * A release gate, not polish. The lore is derived from community-authored,
 * CC BY-SA 3.0 entries; naming the original authors and linking every cited page is
 * the licence obligation. Wording is factual by design — every sentence is a checkable
 * claim, and it reads like a colophon rather than marketing.
 */
export function Credits({ onClose }: { onClose: () => void }): React.JSX.Element {
  const levels = [...Array(11).keys()].map((i) => getLevel(String(i)));
  return (
    <div className="overlay">
      <div className="card" style={{ maxWidth: 640, maxHeight: '84vh', overflowY: 'auto' }}>
        <h2>About and attribution</h2>
        <p style={{ fontSize: 13 }}>
          This is an unofficial fan project. It is not affiliated with, endorsed by, or connected to
          the Backrooms Wiki or any of its contributors. The Backrooms is a collaborative fiction;
          the levels, entities and phenomena depicted here are derived from community-authored
          entries on the Backrooms Wiki, licensed{' '}
          <a
            href="https://creativecommons.org/licenses/by-sa/3.0/"
            target="_blank"
            rel="noopener noreferrer"
          >
            CC BY-SA 3.0
          </a>
          . All descriptive text in this simulator is original writing, not reproduced from those
          entries. Each level and entity links to its source page and names its original authors.
        </p>
        <p style={{ fontSize: 13 }}>
          The concept originated in an anonymous post to 4chan&rsquo;s /x/ board in May 2019. Kane
          Pixels&rsquo; 2022 found-footage series is a separate work that popularised the aesthetic.
          Both are described here rather than reproduced.
        </p>

        <div className="rule">Cited pages</div>
        <div style={{ fontSize: 10, color: 'var(--ui-dim)', lineHeight: 1.8 }}>
          {levels.map((l) => (
            <div key={l.id}>
              <a href={l.source.url} target="_blank" rel="noopener noreferrer">
                {l.source.title}
              </a>{' '}
              — {l.source.authors.join(', ')} · retrieved {l.source.retrieved}
            </div>
          ))}
        </div>

        <div className="actions">
          <button type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
