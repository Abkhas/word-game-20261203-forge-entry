// Paints every screen as DOM (cards are real buttons, so the text stays sharp when the
// screenshot is shrunk) and keeps a small ember canvas glowing behind it. draw() runs only
// when the round changes; paintEmbers() runs every animation frame.
import { createRandom } from './random.js';
import { bestForge, rankTitle } from './forge.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

const EMBER_COUNT = 46;

export function createRenderer() {
  const canvas = document.getElementById('embers');
  const ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const screens = {
    [SCREEN_TITLE]: $('screen-title'),
    [SCREEN_PLAY]: $('screen-play'),
    [SCREEN_END]: $('screen-end'),
  };

  let embers = [];
  let emberRandom = createRandom(1);

  function seedEmbers(seed) {
    emberRandom = createRandom(seed);
    embers = [];
    for (let i = 0; i < EMBER_COUNT; i += 1) {
      embers.push({
        x: emberRandom(), y: emberRandom(), r: 1 + emberRandom() * 2.6,
        speed: 0.00012 + emberRandom() * 0.00035, drift: (emberRandom() - 0.5) * 0.00006,
        alpha: 0.25 + emberRandom() * 0.55, hue: emberRandom(),
      });
    }
  }

  function sizeCanvas() {
    const w = canvas.clientWidth || 1280;
    const h = canvas.clientHeight || 720;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  /** One ember frame at time `t` (seconds); deterministic for a fixed seed and t. */
  function paintEmbers(t) {
    sizeCanvas();
    const w = canvas.width;
    const h = canvas.height;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#17110c');
    g.addColorStop(0.72, '#1d130b');
    g.addColorStop(1, '#2a1708');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (const e of embers) {
      const y = ((e.y - e.speed * t) % 1 + 1) % 1;
      const x = (e.x + e.drift * t + Math.sin(t * 0.7 + e.y * 20) * 0.004 + 1) % 1;
      const flicker = 0.75 + 0.25 * Math.sin(t * 3 + e.y * 40);
      ctx.globalAlpha = e.alpha * flicker;
      ctx.fillStyle = e.hue > 0.6 ? '#ffd27a' : '#ff8c2e';
      ctx.beginPath();
      ctx.arc(x * w, y * h, e.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawHand(round) {
    const hand = $('hand');
    hand.innerHTML = '';
    round.hand.forEach((half, index) => {
      const card = document.createElement('button');
      card.className = 'card';
      card.dataset.index = String(index);
      if (round.selected.includes(index)) card.classList.add('selected');
      if (round.hintPair && round.hintPair.includes(index)) card.classList.add('hint');
      const key = document.createElement('span');
      key.className = 'key';
      key.textContent = String(index + 1);
      card.appendChild(key);
      card.appendChild(document.createTextNode(half));
      hand.appendChild(card);
    });
  }

  function drawForgedList(round) {
    const list = $('forged-list');
    list.innerHTML = '';
    for (const entry of round.forged) {
      const li = document.createElement('li');
      const name = document.createElement('b');
      name.textContent = entry.word;
      const points = document.createElement('span');
      points.textContent = `+${entry.points}`;
      li.appendChild(name);
      li.appendChild(points);
      list.appendChild(li);
    }
    $('forged-empty').style.display = round.forged.length === 0 ? '' : 'none';
  }

  function drawPlay(round, best) {
    $('hud-score').textContent = String(round.score);
    $('hud-best').textContent = String(Math.max(best, round.score));
    $('hud-chain').textContent = `x${round.chain}`;
    $('hud-strikes').textContent = String(round.forgesLeft);
    $('heat-fill').style.width = `${round.heat}%`;
    $('heat-badge').classList.toggle('hidden', !round.blazing);
    const banner = $('banner');
    banner.classList.toggle('big', round.bannerBig);
    $('banner-word').textContent = round.lastForge ? round.lastForge.word : 'WORD FORGE';
    const points = $('banner-points');
    if (round.lastForge) {
      const bits = [`+${round.lastForge.points}  ·  CHAIN x${round.lastForge.chain}`];
      if (round.lastForge.masterwork) bits.push('MASTERWORK');
      if (round.lastForge.blazing) bits.push('BLAZING ×2');
      points.textContent = bits.join('  ·  ');
    } else points.textContent = '';
    const feedback = $('feedback');
    feedback.textContent = round.feedback;
    feedback.classList.toggle('bad', round.feedback.includes('fizzles'));
    $('hint-count').textContent = String(round.hintsLeft);
    $('forge-btn').classList.toggle('disabled', round.selected.length !== 2);
    $('forge-btn').setAttribute('aria-disabled', String(round.selected.length !== 2));
    drawHand(round);
    drawForgedList(round);
  }

  function drawEnd(round, best) {
    $('end-score').textContent = String(round.score);
    $('end-rank').textContent = rankTitle(round.score);
    const bestEntry = bestForge(round);
    $('end-best-forge').textContent = bestEntry ? `${bestEntry.word}  (+${bestEntry.points})` : '—';
    $('end-best-note').textContent = bestEntry
      ? `${bestEntry.word.length} letters — the longest forge of the round.`
      : '';
    const list = $('end-words');
    list.innerHTML = '';
    for (const entry of round.forged) {
      const li = document.createElement('li');
      const name = document.createElement('b');
      name.textContent = entry.word;
      const points = document.createElement('span');
      points.textContent = `+${entry.points}`;
      li.appendChild(name);
      li.appendChild(points);
      list.appendChild(li);
    }
    $('end-best').textContent = String(best);
  }

  function draw(round, screen, best) {
    for (const [name, el] of Object.entries(screens)) el.classList.toggle('hidden', name !== screen);
    if (screen === SCREEN_TITLE) $('title-best').textContent = String(best);
    else if (screen === SCREEN_PLAY) drawPlay(round, best);
    else if (screen === SCREEN_END) drawEnd(round, best);
  }

  seedEmbers(7);
  return { draw, paintEmbers, seedEmbers };
}
