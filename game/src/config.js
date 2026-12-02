// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer lays the DOM out to fill the window, so no rule below depends on the
// screen size.

/** Cards in the hand, and hammer strikes (forge attempts) in one round. */
export const HAND_SIZE = 6;
export const FORGES_PER_ROUND = 10;

/** Points: each letter is worth 10, times the chain, plus the masterwork bonus. */
export const POINTS_PER_LETTER = 10;
export const MASTERWORK_MIN_LENGTH = 10;
export const MASTERWORK_BONUS = 50;

/** Heat: a good forge warms the forge, a fizzle cools it; full heat is BLAZING. */
export const HEAT_PER_FORGE = 25;
export const HEAT_LOSS_FIZZLE = 15;
export const HEAT_MAX = 100;
export const BLAZING_RESET = 25;
/** A blazing forge scores double, then the heat drops back to BLAZING_RESET. */
export const BLAZING_MULTIPLIER = 2;

/** Hints per round; a hint lights one forgeable pair in the hand. */
export const HINTS_PER_ROUND = 3;

/** Rank titles on the end screen, by final score. */
export const RANKS = [
  { min: 1200, title: 'MASTER SMITH' },
  { min: 600, title: 'JOURNEYMAN' },
  { min: 0, title: 'APPRENTICE' },
];

export const PALETTE = {
  backdrop: '#17110c',
  panel: '#241a12',
  panelEdge: '#4a3220',
  ember: '#ff9a3c',
  flame: '#ffb347',
  gold: '#f2c94c',
  cream: '#f7ead2',
  muted: '#b99f7e',
  card: '#2e2115',
  cardEdge: '#6b4a26',
  cardHot: '#ff8c2e',
  good: '#7ddc8a',
  bad: '#ff7a6b',
};

export const FONT_SERIF = 'Georgia, "Times New Roman", serif';
export const FONT_SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'word-forge.best';
