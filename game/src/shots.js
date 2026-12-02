// The screenshot scenes behind ?shot=start|play|forge|end. Each one plays the real rules
// forward from a fresh round at a fixed seed, steered by a scripted autopilot that always
// strikes the first forgeable pair — so every frame is what a short game really looks like
// and the same seed always gives the same frame.
import { createRound, dealHand, forgeablePairs, strikeForge } from './forge.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Forge the first forgeable pair in the hand, once. */
function forgeOnce(round) {
  const pairs = forgeablePairs(round.hand);
  if (pairs.length === 0) throw new Error('shot autopilot: no forgeable pair in hand');
  round.selected = [pairs[0][0], pairs[0][1]];
  strikeForge(round);
}

/** Forge STARFISH on purpose: force the two halves into the hand, then strike them. */
function forgeStarfish(round) {
  const filler = [];
  while (filler.length < 4) {
    if (round.deck.length === 0) break;
    const half = round.deck.pop();
    if (half !== 'STAR' && half !== 'FISH' && !filler.includes(half)) filler.push(half);
  }
  round.hand = ['STAR', 'FISH', ...filler];
  round.selected = [0, 1];
  strikeForge(round);
}

/**
 * Set `round` to the named scene and return the screen to draw over it and the best score
 * to show. start: the title. play: two words forged, chain x2, heat half full, one half
 * picked. forge: a third strike, STARFISH at chain x3. end: a whole round played through.
 */
export function stageShot(name, round) {
  if (name !== 'play' && name !== 'forge' && name !== 'end') {
    return { screen: SCREEN_TITLE, best: 1240 };
  }
  dealHand(round);
  if (name === 'play') {
    forgeOnce(round);
    forgeOnce(round);
    round.bannerBig = false;
    round.selected = [0];
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'forge') {
    forgeOnce(round);
    forgeOnce(round);
    forgeStarfish(round);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  // end: play the round out, always striking the first forgeable pair.
  while (round.forgesLeft > 0) forgeOnce(round);
  return { screen: SCREEN_END, best: round.score };
}
