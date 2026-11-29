// Ember & Tide — keyboard input. Two players share one keyboard: P1 on
// WASD + F/G/H, P2 on arrows + J/K/L. Each side reports held directions and
// edge-triggered attack presses, so the combat code never touches key codes.
const P1_KEYS = {
  left: ['KeyA'],
  right: ['KeyD'],
  up: ['KeyW'],
  down: ['KeyS'],
  jab: ['KeyF'],
  heavy: ['KeyG'],
  special: ['KeyH'],
};

const P2_KEYS = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  up: ['ArrowUp'],
  down: ['ArrowDown'],
  jab: ['KeyJ'],
  heavy: ['KeyK'],
  special: ['KeyL'],
};

export function makeInput() {
  return {
    held: new Set(),
    pressed: new Set(), // edge-triggered: cleared at the end of each tick
    p1: blankPad(),
    p2: blankPad(),
  };
}

function blankPad() {
  return {
    left: false, right: false, up: false, down: false,
    jab: false, heavy: false, special: false,
    jabPressed: false, heavyPressed: false, specialPressed: false,
    upPressed: false,
  };
}

function readPad(held, pressed, map, pad) {
  pad.left = map.left.some((k) => held.has(k));
  pad.right = map.right.some((k) => held.has(k));
  pad.up = map.up.some((k) => held.has(k));
  pad.down = map.down.some((k) => held.has(k));
  pad.jab = map.jab.some((k) => held.has(k));
  pad.heavy = map.heavy.some((k) => held.has(k));
  pad.special = map.special.some((k) => held.has(k));
  pad.jabPressed = map.jab.some((k) => pressed.has(k));
  pad.heavyPressed = map.heavy.some((k) => pressed.has(k));
  pad.specialPressed = map.special.some((k) => pressed.has(k));
  pad.upPressed = map.up.some((k) => pressed.has(k));
}

/** Refresh both pads from the raw key sets. Call once per tick. */
export function pollInput(input) {
  readPad(input.held, input.pressed, P1_KEYS, input.p1);
  readPad(input.held, input.pressed, P2_KEYS, input.p2);
}

/** Clear edge-triggered presses after the tick has consumed them. */
export function endTickInput(input) {
  input.pressed.clear();
}

/** Attach window key listeners; returns a detach function. */
export function attachKeyboard(input, onKey) {
  const down = (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(event.code);
    input.held.add(event.code);
    if (onKey) onKey(event.code);
  };
  const up = (event) => {
    input.held.delete(event.code);
  };
  const blur = () => {
    input.held.clear();
    input.pressed.clear();
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', blur);
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
    window.removeEventListener('blur', blur);
  };
}
