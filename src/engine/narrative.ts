/**
 * Turning simulation events into found-footage log lines.
 *
 * Two ideas do the work here.
 *
 * SPECIFICITY CASCADE. A template id is a dotted path, and lookup walks from most
 * to least specific: `encounter.chaser.hounds` -> `encounter.chaser` -> `encounter`.
 * So a Hound encounter reads differently from a generic chase without every one of
 * twenty-one entities needing bespoke lines, and adding lines for one entity later
 * is purely additive.
 *
 * SHUFFLE BAGS. Picking randomly from six lines shows a repeat about a third of the
 * time, and a repeated sentence reads as the simulation being shallow — it is the
 * fastest way to break the illusion that these are people. A bag guarantees all six
 * before any repeat.
 */
import { findTemplate } from '../content/registry';
import type { LogSeverity } from '../shared/protocol';
import { ShuffleBag, type Rng } from './rng';

export interface Slots {
  who?: string;
  entity?: string;
  level?: string;
  item?: string;
  exit?: string;
  outpost?: string;
  cause?: string;
  stage?: number | string;
}

export interface RenderedLine {
  text: string;
  severity: LogSeverity;
}

/**
 * Bags are cached per template id for the life of the run, which is what makes the
 * no-quick-repeats guarantee hold across ticks rather than only within one.
 */
export class NarrativeRenderer {
  private readonly bags = new Map<string, ShuffleBag<string>>();

  /**
   * Resolve `id` by specificity and render it.
   *
   * Falls back to a plain readable line rather than throwing: a missing template is
   * a content gap, and taking down the sim over one would be the wrong trade for an
   * unattended run.
   */
  render(id: string, slots: Slots, rng: Rng): RenderedLine {
    const parts = id.split('.');
    for (let n = parts.length; n > 0; n--) {
      const candidate = parts.slice(0, n).join('.');
      const tpl = findTemplate(candidate);
      if (tpl === undefined) continue;

      let bag = this.bags.get(candidate);
      if (bag === undefined) {
        bag = new ShuffleBag(tpl.lines);
        this.bags.set(candidate, bag);
      }
      return { text: fill(bag.draw(rng), slots), severity: tpl.severity };
    }

    return {
      text: fill(`{who}: ${parts[parts.length - 1] ?? 'something happened'}.`, slots),
      severity: 'flavour',
    };
  }
}

function fill(template: string, slots: Slots): string {
  return template.replace(/\{(\w+)\}/g, (_match, key: string) => {
    const v = (slots as Record<string, unknown>)[key];
    return v === undefined || v === null ? '' : String(v);
  });
}

/** Sim seconds -> the HH:MM:SS timecode the archive framing wants. */
export function timecode(simSec: number): string {
  const total = Math.max(0, Math.floor(simSec));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Sim seconds -> "3h 12m", for the uncharted silence counter and survival times. */
export function duration(simSec: number): string {
  const total = Math.max(0, Math.floor(simSec));
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}
