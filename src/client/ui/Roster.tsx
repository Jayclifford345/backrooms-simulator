/**
 * The living roster.
 *
 * Ten rows, always. The UNCHARTED group at the bottom is the honest presentation of
 * a wanderer who has taken a canon exit to a level this archive has not charted:
 * they are off-contact, the silence counter runs, and the link to the real wiki entry
 * still works. That turns the limitation into the most interesting thing on the panel.
 */
import { getLevel } from '../../content/registry';
import { duration } from '../../engine/narrative';
import { stateName, threatName, unpackVital } from '../../shared/protocol';
import type { RosterEntry, WandererWireInfo } from '../../shared/protocol';
import { FactionMark, StateMark } from './marks';

interface Props {
  roster: RosterEntry[];
  simSec: number;
  info: (id: number) => WandererWireInfo | undefined;
  selectedId: number | null;
  onSelect: (id: number) => void;
}

export function Roster({ roster, simSec, info, selectedId, onSelect }: Props): React.JSX.Element {
  const onMap = roster.filter((r) => r.silentForSimSec === 0);
  const uncharted = roster.filter((r) => r.silentForSimSec > 0);

  return (
    <section aria-label="Wanderers">
      <div className="rule">
        Wanderers <span style={{ marginLeft: 'auto' }}>{roster.length} / 10</span>
      </div>

      {onMap.map((r) => (
        <Row
          key={r.id}
          r={r}
          simSec={simSec}
          info={info(r.id)}
          selected={r.id === selectedId}
          onSelect={onSelect}
        />
      ))}

      {uncharted.length > 0 && (
        <div className="uncharted-group">
          <div className="rule">Uncharted ({uncharted.length})</div>
          {uncharted.map((r) => (
            <UnchartedRow
              key={r.id}
              r={r}
              info={info(r.id)}
              selected={r.id === selectedId}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function Row({
  r,
  simSec,
  info,
  selected,
  onSelect,
}: {
  r: RosterEntry;
  simSec: number;
  info: WandererWireInfo | undefined;
  selected: boolean;
  onSelect: (id: number) => void;
}): React.JSX.Element {
  const lvl = getLevel(r.levelId);
  const threat = threatName(r.threat);
  const state = stateName(r.state);
  const cls = threat === 'contact' ? ' contact' : threat !== 'idle' ? ' threatened' : '';

  return (
    <button
      type="button"
      className={`roster-row${cls}`}
      aria-pressed={selected}
      onClick={() => onSelect(r.id)}
    >
      <span className="top">
        <span
          className="dotmark"
          style={{ background: `hsl(${info?.hue ?? 200} 45% 62%)` }}
          aria-hidden="true"
        />
        {info !== undefined && <FactionMark id={info.faction} size={11} />}
        <span className="who">
          {info?.tag ?? `#${r.id}`} {info?.name ?? ''}
        </span>
        <span className="where">L{lvl.displayNumber}</span>
      </span>

      <Bars r={r} />

      <span className={threat === 'contact' ? 'alert' : threat !== 'idle' ? 'warn' : ''}>
        {threat === 'contact' ? (
          '⚠ IN CONTACT'
        ) : threat === 'hunting' ? (
          '⚠ SOMETHING IS CLOSING'
        ) : (
          <>
            <StateMark state={state} /> {state}
          </>
        )}
        {' · '}
        <span style={{ color: 'var(--ui-dimmer)' }}>
          {duration(simSec - r.enteredAtSimSec)} survived
        </span>
      </span>
    </button>
  );
}

function UnchartedRow({
  r,
  info,
  selected,
  onSelect,
}: {
  r: RosterEntry;
  info: WandererWireInfo | undefined;
  selected: boolean;
  onSelect: (id: number) => void;
}): React.JSX.Element {
  const lvl = getLevel(r.levelId);
  return (
    <div className={`roster-row${selected ? ' selected' : ''}`} style={{ opacity: 0.85 }}>
      <span className="top">
        <span className="dotmark" style={{ background: 'var(--ui-dimmer)' }} aria-hidden="true" />
        <button
          type="button"
          onClick={() => onSelect(r.id)}
          style={{
            border: 0,
            padding: 0,
            textTransform: 'none',
            letterSpacing: 'normal',
            fontSize: 11,
          }}
        >
          {info?.tag ?? `#${r.id}`} {info?.name ?? ''}
        </button>
        <span className="where">Level {lvl.displayNumber}</span>
      </span>
      <span style={{ fontSize: 10, color: 'var(--ui-dim)' }}>
        no contact for {duration(r.silentForSimSec)} ·{' '}
        <a href={lvl.source.url} target="_blank" rel="noopener noreferrer">
          source ↗
        </a>
      </span>
    </div>
  );
}

function Bars({ r }: { r: RosterEntry }): React.JSX.Element {
  return (
    <span className="bars">
      <Bar label="HP" value={unpackVital(r.health)} />
      <Bar label="SAN" value={unpackVital(r.sanity)} />
      <Bar label="HYD" value={unpackVital(r.hydration)} />
    </span>
  );
}

export function Bar({ label, value }: { label: string; value: number }): React.JSX.Element {
  const cls = value < 0.18 ? 'bar crit' : value < 0.4 ? 'bar low' : 'bar';
  return (
    <>
      <span>{label}</span>
      <span
        className={cls}
        role="meter"
        aria-valuenow={Math.round(value * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
      >
        <i style={{ width: `${Math.round(value * 100)}%` }} />
      </span>
    </>
  );
}
