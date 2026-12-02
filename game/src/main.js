// Boot and the one loop: input is read every frame, the round advances only on the
// player's actions, and the renderer paints what changed. The ember canvas glows behind
// it all. The game moves between three screens: title, play and end of round.
//
// ?seed=N fixes the dealt hand. ?shot=start|play|forge|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import {
  createRound,
  dealHand,
  rankTitle,
  strikeForge,
  useHint,
} from './forge.js';
import {
  ACTION_FORGE,
  ACTION_HINT,
  ACTION_RESTART,
  ACTION_START,
  createInput,
} from './input.js';
import { createRenderer, SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const status = document.getElementById('status');
const renderer = createRenderer();
let round = createRound(createRandom(seed));

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  renderer.seedEmbers(seed);
  const scene = stageShot(name, round);
  let painted = 0;
  function paint() {
    renderer.paintEmbers(1.6);
    renderer.draw(round, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();
  let dirty = true;

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startRound() {
    round = createRound(createRandom(Math.floor(Math.random() * 4294967296)));
    dealHand(round);
    screen = SCREEN_PLAY;
    dirty = true;
    announce('Playing. Pick two halves, then forge. 10 strikes.');
  }

  function endRound() {
    screen = SCREEN_END;
    if (round.score > best) {
      best = round.score;
      saveBest(best);
    }
    dirty = true;
    announce(`Round over. Score ${round.score}, ${rankTitle(round.score)}. Best ${best}.`);
  }

  function selectCard(index) {
    if (screen !== SCREEN_PLAY || index < 0 || index >= round.hand.length) return;
    const at = round.selected.indexOf(index);
    if (at !== -1) round.selected.splice(at, 1);
    else if (round.selected.length < 2) round.selected.push(index);
    else round.selected = [round.selected[1], index];
    round.bannerBig = false;
    round.hintPair = null;
    dirty = true;
  }

  const input = createInput(document.getElementById('app'), selectCard);

  function handleActions() {
    const actions = input.takeActions();
    if (screen === SCREEN_TITLE) {
      if (actions & (ACTION_START | ACTION_FORGE)) startRound();
      return;
    }
    if (screen === SCREEN_END) {
      if (actions & (ACTION_START | ACTION_FORGE)) startRound();
      return;
    }
    // SCREEN_PLAY
    if (actions & ACTION_RESTART) {
      startRound();
      return;
    }
    if (actions & ACTION_HINT) {
      if (useHint(round)) announce(round.feedback);
      else announce('No hints left, or nothing to hint at.');
      dirty = true;
    }
    if (actions & ACTION_FORGE && round.selected.length === 2) {
      const result = strikeForge(round);
      announce(round.feedback);
      dirty = true;
      if (round.forgesLeft <= 0) endRound();
      else if (!result.ok) dirty = true;
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    renderer.paintEmbers(now / 1000);
    handleActions();
    if (dirty) {
      renderer.draw(round, screen, best);
      dirty = false;
    }
  }

  announce('Word Forge. Press Space or click Start Forging.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
