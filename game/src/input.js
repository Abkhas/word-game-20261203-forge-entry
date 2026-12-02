// Mouse + keyboard input. Clicks are read off data attributes on the page (a card's
// data-index, a button's data-action), so the same handler object drives both; keys are
// 1-6 to pick a card, Enter to forge, H for a hint, R to restart, Space/Enter to start.
// One-shot presses are queued as bit flags and taken once by the loop, so a press between
// two frames is never lost and never counted twice.

export const ACTION_START = 1;
export const ACTION_FORGE = 2;
export const ACTION_HINT = 4;
export const ACTION_RESTART = 8;

const SELECT_KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'];
const FORGE_KEYS = new Set(['Enter', 'NumpadEnter']);
const HINT_KEYS = new Set(['KeyH']);
const RESTART_KEYS = new Set(['KeyR']);
const START_KEYS = new Set(['Space', 'Enter']);

export function createInput(root, onSelect) {
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    const selectIndex = SELECT_KEYS.indexOf(event.code);
    if (selectIndex !== -1) {
      onSelect(selectIndex);
      event.preventDefault();
      return;
    }
    if (FORGE_KEYS.has(event.code)) actions |= ACTION_FORGE;
    else if (HINT_KEYS.has(event.code)) actions |= ACTION_HINT;
    else if (RESTART_KEYS.has(event.code)) actions |= ACTION_RESTART;
    else if (START_KEYS.has(event.code)) actions |= ACTION_START;
    else return;
    event.preventDefault();
  });

  // Cards and buttons announce themselves: data-index on a card, data-action on a button.
  root.addEventListener('click', (event) => {
    const card = event.target.closest('[data-index]');
    if (card) {
      onSelect(Number(card.dataset.index));
      return;
    }
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    if (action === 'start' || action === 'again') actions |= ACTION_START;
    else if (action === 'forge') actions |= ACTION_FORGE;
    else if (action === 'hint') actions |= ACTION_HINT;
    else if (action === 'restart') actions |= ACTION_RESTART;
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
