/**
 * The level switcher.
 *
 * A vertical rail rather than horizontal tabs: eleven rows with occupancy, a danger
 * chip and a heat sparkline do not fit horizontally without collapsing into icons,
 * and vertically each row becomes a scannable data row.
 *
 * Five signals per row, and the point of all five is to answer one question — which
 * level should I be looking at right now:
 *   1. name and canon number
 *   2. occupancy PIPS, not digits (pre-attentive; a digit has to be read)
 *   3. a danger chip from the canon survival class
 *   4. a heat sparkline of recent event intensity
 *   5. a pulsing dot when something is in contact with someone down there
 */
import { getLevel } from '../../content/registry';
import { DANGER_LABEL } from '../../shared/types';
import type { LevelSummary, LevelWireInfo } from '../../shared/protocol';
import { themeFor } from '../render/themes';

interface Props {
  levels: LevelWireInfo[];
  summaries: LevelSummary[];
  activeLevelId: string;
  onSelect: (levelId: string) => void;
}

export function LevelRail({
  levels,
  summaries,
  activeLevelId,
  onSelect,
}: Props): React.JSX.Element {
  const byId = new Map(summaries.map((s) => [s.levelId, s]));

  return (
    <nav className="rail" aria-label="Levels">
      {levels.map((lvl) => {
        const s = byId.get(lvl.id);
        const occupied = s?.wanderers ?? 0;
        const danger = DANGER_LABEL[lvl.survivalClass];
        const theme = themeFor(lvl.id);
        const active = lvl.id === activeLevelId;

        return (
          <button
            key={lvl.id}
            type="button"
            className={`level-row${occupied === 0 ? ' empty' : ''}`}
            aria-current={active}
            onClick={() => onSelect(lvl.id)}
            // Hovering the rail previews eleven different places, which is itself a
            // large part of the appeal — so the accent follows the hovered level.
            style={active ? { ['--lv-accent' as string]: theme.palette.accent } : undefined}
            title={`Level ${lvl.displayNumber} — ${lvl.name}${
              lvl.aliases.length > 0 ? ` (also called ${lvl.aliases.join(', ')})` : ''
            } · ${occupied} here`}
          >
            <span className="name">
              <span className="num">L{lvl.displayNumber}</span>
              <span className="title">{lvl.name}</span>
            </span>
            <span className="meta">
              <Pips count={occupied} />
              <span className={`chip ${danger.toLowerCase()}`}>{danger}</span>
              {(s?.contacts ?? 0) > 0 && <span className="contact-dot" aria-label="contact" />}
              <Heat value={s?.heat ?? 0} />
            </span>
          </button>
        );
      })}
    </nav>
  );
}

/**
 * Occupancy as pips.
 *
 * Deliberately not digits: three filled pips are read pre-attentively, whereas "3"
 * requires actually reading. Hollow pips keep the row's width stable so the heat bar
 * does not jump around as people move.
 */
function Pips({ count }: { count: number }): React.JSX.Element {
  const shown = Math.min(count, 5);
  return (
    <span className="pips" aria-label={`${count} here`}>
      {'◍'.repeat(shown)}
      <span className="hollow">{'◌'.repeat(Math.max(0, 3 - shown))}</span>
      {count > 5 && <span className="hollow">+{count - 5}</span>}
    </span>
  );
}

/** A three-bucket sparkline of recent event intensity. */
function Heat({ value }: { value: number }): React.JSX.Element {
  const bars = [0.35, 0.7, 1].map((threshold, i) => {
    const filled = value >= threshold * 0.34;
    const h = 2 + Math.round(Math.min(1, value / threshold) * 7);
    return (
      <i
        key={i}
        style={{
          height: `${filled ? h : 2}px`,
          background: filled ? 'var(--ui-warn)' : 'var(--ui-line)',
        }}
      />
    );
  });
  return (
    <span className="heat" aria-hidden="true">
      {bars}
    </span>
  );
}

/** The one-line context strip under the map. Present in every layout. */
export function ContextStrip({
  levelId,
  summary,
}: {
  levelId: string;
  summary: LevelSummary | undefined;
}): React.JSX.Element {
  const lvl = getLevel(levelId);
  const danger = DANGER_LABEL[lvl.survivalClass];
  return (
    <div className="context-strip">
      <span className="lv">
        Level {lvl.displayNumber} · &ldquo;{lvl.name}&rdquo;
      </span>
      {lvl.aliases.length > 0 && <span>aka {lvl.aliases.join(', ')}</span>}
      <span>
        Survival class {lvl.survivalClass} · {danger}
      </span>
      <span>{summary?.wanderers ?? 0} here</span>
      <span>{summary?.entities ?? 0} hostile</span>
      {(summary?.deathsHere ?? 0) > 0 && <span>{summary?.deathsHere} died here</span>}
    </div>
  );
}
