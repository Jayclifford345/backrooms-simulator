/**
 * The look of an uncharted level.
 *
 * Stubs are never rendered as a playable map — a wanderer who reaches one is
 * off-contact, not standing somewhere we can draw. But the schema requires a
 * theme, and the level rail still needs a palette for the row, so this is a
 * deliberately washed-out grey: present, legible, and visibly not one of the
 * places we have charted.
 */
import type { Theme } from '../schema';

export const STUB_THEME: Theme = {
  palette: {
    void: '#0B0C0D',
    floor: '#1E2123',
    wall: '#2A2E31',
    accent: '#5A6468',
    light: '#7E8A8E',
    fog: '#2A2E31',
    shadow: '#101214',
    hazard: '#4A3A3A',
    stain: '#191C1E',
    prop: '#33383B',
    water: '#1C2427',
  },
  terrain: { painter: 'roomsAndCorridors', params: { roomScale: 200, wallThickness: 10 } },
  lighting: {
    ambient: 0.12,
    fogOpacity: 0.9,
    revealMode: 'hard',
    exploredPunch: 0,
    wandererLight: null,
    fixtures: 'none',
    modulators: [{ kind: 'vignette', strength: 0.9, softness: 0.4 }],
  },
  passes: [{ kind: 'grain', strength: 0.3 }],
  minimap: 'signalLost',
};
