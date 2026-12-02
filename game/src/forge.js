// The forge rules, pure and testable: dealing a hand, what two halves forge into, what a
// forge scores, and how heat and chain move. No DOM here, no state of its own — the caller
// (main.js) holds the round and asks these questions.
import {
  BLAZING_MULTIPLIER,
  BLAZING_RESET,
  FORGES_PER_ROUND,
  HAND_SIZE,
  HEAT_LOSS_FIZZLE,
  HEAT_MAX,
  HEAT_PER_FORGE,
  HINTS_PER_ROUND,
  MASTERWORK_BONUS,
  MASTERWORK_MIN_LENGTH,
  POINTS_PER_LETTER,
  RANKS,
} from './config.js';
import { HALVES, wordOf } from './words.js';
import { shuffled } from './random.js';

/** A fresh round: a shuffled deck, a hand of six, and every counter at its start. */
export function createRound(random) {
  return {
    deck: shuffled(HALVES, random),
    hand: [],
    selected: [],
    forged: [],
    score: 0,
    chain: 1,
    heat: 0,
    blazing: false,
    hintsLeft: HINTS_PER_ROUND,
    forgesLeft: FORGES_PER_ROUND,
    feedback: 'Pick two halves, then strike the anvil.',
    lastForge: null,
    bannerBig: false,
    hintPair: null,
    random,
  };
}

/** All index pairs in `hand` that forge a real word, as [i, j, word]. */
export function forgeablePairs(hand) {
  const found = [];
  for (let i = 0; i < hand.length; i += 1) {
    for (let j = i + 1; j < hand.length; j += 1) {
      const word = wordOf(hand[i], hand[j]);
      if (word) found.push([i, j, word]);
    }
  }
  return found;
}

/** Deal a hand of six from the deck, then make sure it holds at least one forgeable pair. */
export function dealHand(round) {
  const hand = [];
  while (hand.length < HAND_SIZE) {
    if (round.deck.length === 0) round.deck = shuffled(HALVES, round.random);
    const half = round.deck.pop();
    if (!hand.includes(half)) hand.push(half);
  }
  round.hand = hand;
  ensurePair(round);
  return round.hand;
}

/**
 * After a forge, the two spent halves are replaced from the deck (never a half already in
 * the hand), and the hand is checked again: a hand with nothing forgeable is a dead hand,
 * so one card is swapped for a half that pairs with a card already there.
 */
export function replaceHalves(round, spent) {
  for (const index of spent) {
    let next = null;
    while (next === null || round.hand.includes(next)) {
      if (round.deck.length === 0) round.deck = shuffled(HALVES, round.random);
      next = round.deck.pop();
    }
    round.hand[index] = next;
  }
  ensurePair(round);
}

function ensurePair(round) {
  if (forgeablePairs(round.hand).length > 0) return;
  // Find a half in the deck that pairs with some card already in the hand, and swap it in.
  for (let slot = 0; slot < round.hand.length; slot += 1) {
    for (const half of round.deck) {
      if (round.hand.includes(half)) continue;
      if (wordOf(round.hand[slot], half)) {
        round.hand[(slot + 1) % round.hand.length] = half;
        return;
      }
    }
  }
  // The deck is exhausted in a strange order: rebuild it and try once more.
  round.deck = shuffled(HALVES, round.random);
  for (let slot = 0; slot < round.hand.length; slot += 1) {
    for (const half of round.deck) {
      if (round.hand.includes(half)) continue;
      if (wordOf(round.hand[slot], half)) {
        round.hand[(slot + 1) % round.hand.length] = half;
        return;
      }
    }
  }
}

/** Points for a word at a chain, before any blazing double. */
export function scoreWord(word, chain, blazing) {
  const masterwork = word.length >= MASTERWORK_MIN_LENGTH;
  let points = word.length * POINTS_PER_LETTER * chain + (masterwork ? MASTERWORK_BONUS : 0);
  if (blazing) points *= BLAZING_MULTIPLIER;
  return { points, masterwork };
}

/**
 * Strike the forge with the two selected halves. Returns what happened; the round is
 * updated in place: a good forge scores, warms the forge and grows the chain; a fizzle
 * cools it and breaks the chain. Either way one hammer strike is spent.
 */
export function strikeForge(round) {
  const [i, j] = round.selected;
  const word = wordOf(round.hand[i], round.hand[j]);
  round.forgesLeft -= 1;
  round.hintPair = null;
  round.selected = [];
  if (!word) {
    round.chain = 1;
    round.heat = Math.max(0, round.heat - HEAT_LOSS_FIZZLE);
    round.blazing = false;
    round.bannerBig = false;
    round.feedback = `${round.hand[i]} + ${round.hand[j]} fizzles — no such word. The forge cools.`;
    return { ok: false, word: null };
  }
  const wasBlazing = round.blazing;
  const { points, masterwork } = scoreWord(word, round.chain, wasBlazing);
  round.score += points;
  round.forged.push({ word, points });
  round.lastForge = { word, points, chain: round.chain, masterwork, blazing: wasBlazing };
  round.bannerBig = true;
  if (wasBlazing) {
    round.heat = BLAZING_RESET;
    round.blazing = false;
  } else {
    round.heat = Math.min(HEAT_MAX, round.heat + HEAT_PER_FORGE);
    round.blazing = round.heat >= HEAT_MAX;
  }
  round.chain += 1;
  const bits = [`${word} forged! +${points} at CHAIN x${round.lastForge.chain}`];
  if (masterwork) bits.push('MASTERWORK +50');
  if (wasBlazing) bits.push('BLAZING x2!');
  else if (round.blazing) bits.push('The forge is BLAZING — next forge scores double!');
  round.feedback = bits.join('  ·  ');
  replaceHalves(round, [i, j]);
  return { ok: true, word, points };
}

/** Spend one hint: return a forgeable pair to light up, or null when hints are gone. */
export function useHint(round) {
  if (round.hintsLeft <= 0) return null;
  const pairs = forgeablePairs(round.hand);
  if (pairs.length === 0) return null;
  round.hintsLeft -= 1;
  const [i, j] = pairs[Math.floor(round.random() * pairs.length)];
  round.hintPair = [i, j];
  round.feedback = `QUENCH: ${round.hand[i]} + ${round.hand[j]} will forge. ${round.hintsLeft} hint${round.hintsLeft === 1 ? '' : 's'} left.`;
  return round.hintPair;
}

/** The best forge of the round: longest word, ties broken by points. */
export function bestForge(round) {
  let best = null;
  for (const entry of round.forged) {
    if (!best || entry.word.length > best.word.length
      || (entry.word.length === best.word.length && entry.points > best.points)) best = entry;
  }
  return best;
}

/** The rank title a final score earns. */
export function rankTitle(score) {
  for (const rank of RANKS) if (score >= rank.min) return rank.title;
  return 'APPRENTICE';
}
