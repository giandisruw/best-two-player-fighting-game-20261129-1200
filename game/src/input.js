// Ember Clash — keyboard and mouse input. Each frame the game reads held keys
// plus the edge presses (punch/kick/special/jump fire once per press) and then
// clears the edges, so a held key never auto-repeats an attack.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  punch: 'KeyF', kick: 'KeyG', special: 'KeyH',
};
const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  punch: 'KeyK', kick: 'KeyL', special: 'Semicolon',
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let actions = 0;
  const clicks = [];

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    if (event.code === 'Enter' || event.code === 'Space') actions |= ACTION_CONFIRM;
    if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    // Keep arrows/space from scrolling the page while fighting.
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onMouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    clicks.push({
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    });
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);

  function playerState(keys) {
    return {
      left: held.has(keys.left),
      right: held.has(keys.right),
      jump: pressed.has(keys.jump),
      block: held.has(keys.block),
      punch: pressed.has(keys.punch),
      kick: pressed.has(keys.kick),
      special: pressed.has(keys.special),
    };
  }

  return {
    /** Held + pressed state for both fighters this frame; clears the edges. */
    takePlayers() {
      const out = [playerState(P1_KEYS), playerState(P2_KEYS)];
      pressed.clear();
      return out;
    },
    /** One-shot UI actions (confirm / pause) since the last read. */
    takeActions() {
      const out = actions;
      actions = 0;
      return out;
    },
    /** Mouse clicks since the last read, in canvas coordinates. */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    isHeld(code) { return held.has(code); },
    /** True if the key went down since the last takePlayers() (call before it). */
    wasPressed(code) { return pressed.has(code); },
  };
}
