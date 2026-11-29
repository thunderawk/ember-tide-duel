// Ember & Tide — the CPU opponent. A small state machine that reads the
// fight like a beginner would: close the distance, swing when in reach,
// block when the foe winds up, and sometimes jump in or back off. It is
// beatable on purpose — a sparring partner, not a frame-perfect wall.
import { MOVES } from './config.js';

export function makeAI() {
  return {
    thinkTimer: 0,
    plan: 'approach', // approach | attack | retreat | block | jumpIn
    planTimer: 0,
    reaction: 0,
  };
}

/** Write a synthetic pad for the CPU fighter, one tick at a time. */
export function stepAI(ai, me, foe, pad, dt) {
  ai.thinkTimer -= dt;
  ai.planTimer -= dt;
  const distance = Math.abs(foe.x - me.x);
  const towardMe = foe.facing === (foe.x < me.x ? 1 : -1);
  const foeAttacking = foe.state === 'attack' && foe.moveFrame < MOVES[foe.move].startup + MOVES[foe.move].active;

  // Pick a new plan when the old one expires.
  if (ai.planTimer <= 0) {
    const roll = Math.random();
    if (foeAttacking && roll < 0.45) {
      ai.plan = 'block';
      ai.planTimer = 0.35 + Math.random() * 0.3;
    } else if (distance > 200 && roll < 0.55) {
      ai.plan = 'approach';
      ai.planTimer = 0.4 + Math.random() * 0.5;
    } else if (distance > 200 && roll < 0.68) {
      ai.plan = 'jumpIn';
      ai.planTimer = 0.5;
    } else if (distance < 110 && roll < 0.6) {
      ai.plan = 'attack';
      ai.planTimer = 0.3 + Math.random() * 0.4;
    } else if (distance < 90 && roll < 0.75) {
      ai.plan = 'retreat';
      ai.planTimer = 0.3 + Math.random() * 0.3;
    } else {
      ai.plan = 'approach';
      ai.planTimer = 0.3;
    }
  }

  // Clear the pad, then fill it from the plan.
  pad.left = false;
  pad.right = false;
  pad.up = false;
  pad.down = false;
  pad.jabPressed = false;
  pad.heavyPressed = false;
  pad.specialPressed = false;
  pad.upPressed = false;

  const toward = foe.x > me.x ? 'right' : 'left';
  const away = foe.x > me.x ? 'left' : 'right';
  if (ai.plan === 'approach') {
    pad[toward] = true;
  } else if (ai.plan === 'retreat') {
    pad[away] = true;
  } else if (ai.plan === 'block') {
    pad[away] = true;
    pad.down = Math.random() < 0.3;
  } else if (ai.plan === 'jumpIn') {
    pad[toward] = true;
    if (ai.planTimer > 0.35 && me.onGround) pad.upPressed = true;
    if (distance < 130 && me.onGround && Math.random() < 0.06) pad.heavyPressed = true;
  } else if (ai.plan === 'attack') {
    if (distance < 95) {
      // In jab range: mostly jabs, sometimes a heavy, special when charged.
      const roll = Math.random();
      if (me.meter >= 50 && roll < 0.18) pad.specialPressed = true;
      else if (roll < 0.55) pad.jabPressed = true;
      else if (roll < 0.7 && distance < 130) pad.heavyPressed = true;
      else pad[toward] = true;
    } else if (distance < 150) {
      pad.heavyPressed = Math.random() < 0.08;
      pad[toward] = true;
    } else {
      pad[toward] = true;
    }
  }

  // A slow reaction: the CPU sometimes just stands and watches.
  if (ai.thinkTimer <= 0) {
    ai.thinkTimer = 0.5 + Math.random() * 0.8;
    if (Math.random() < 0.15) {
      pad.left = false;
      pad.right = false;
      pad.jabPressed = false;
      pad.heavyPressed = false;
      pad.specialPressed = false;
    }
  }
  void towardMe;
}
