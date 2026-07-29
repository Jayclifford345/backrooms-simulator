/**
 * The small inline marks the panels share.
 *
 * Each is a single path from `render/glyphs`, sized by the caller and filled with
 * `currentColor` unless it has a colour of its own. Keeping them here rather than
 * inlining the `<svg>` at each call site means the roster and the subject file cannot
 * drift apart on size, viewBox or fill rule — which they did while these were unicode
 * characters rendering at a different weight in every panel.
 */
import { FACTION_DEFS } from '../../content/factions';
import {
  ARCHETYPE_PORTRAIT,
  FACTION_PATH,
  ITEM_PATH,
  PORTRAIT_PLATE,
  STATE_PATH,
} from '../render/glyphs';

/** A faction's insignia, in the faction's own colour. */
export function FactionMark({ id, size }: { id: string; size: number }): React.JSX.Element | null {
  const d = FACTION_PATH[id];
  // `hostile` is a faction in the vocabulary but not an organisation with a badge.
  if (d === undefined) return null;
  const color = FACTION_DEFS.find((f) => f.id === id)?.color ?? 'currentColor';
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="mark">
      <path d={d} fill={color} fillRule="evenodd" />
    </svg>
  );
}

/** What a wanderer is doing. Inherits colour from the status line it sits in. */
export function StateMark({
  state,
  size = 11,
}: {
  state: string;
  size?: number;
}): React.JSX.Element | null {
  const d = STATE_PATH[state];
  if (d === undefined) return null;
  return (
    <svg width={size} height={size} viewBox="-6 -6 12 12" aria-hidden="true" className="mark">
      <path d={d} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

/**
 * An inventory item.
 *
 * Inherits `currentColor`, which is how it picks up the `--ui-dimmer` broken-item state
 * from the list item around it for free.
 */
export function ItemMark({
  id,
  size = 12,
}: {
  id: string;
  size?: number;
}): React.JSX.Element | null {
  const d = ITEM_PATH[id];
  if (d === undefined) return null;
  return (
    <svg width={size} height={size} viewBox="-7 -7 14 14" aria-hidden="true" className="mark">
      <path d={d} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

/**
 * A subject's portrait.
 *
 * Anonymous on purpose — the archive would not have good photographs of missing
 * people. The plate frame sits behind the figure in a dimmer tone so the whole thing
 * reads as a filed record rather than an avatar.
 */
export function ArchetypePortrait({
  archetypeId,
  size = 52,
}: {
  archetypeId: string;
  size?: number;
}): React.JSX.Element | null {
  const d = ARCHETYPE_PORTRAIT[archetypeId];
  if (d === undefined) return null;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="portrait">
      <path d={PORTRAIT_PLATE} fill="#3a4340" fillRule="evenodd" />
      <path d={d} fill="var(--ui-text)" />
    </svg>
  );
}
