// Ember & Tide — the fight itself. One fixed tick (1/60 s) moves a fighter,
// resolves its attack, and answers the one question combat ever asks: did
// this swing land, and was it blocked? Hit-stop, knockback, meter and stun
// all live here; the round flow lives in main.js.
import { ARENA, FIGHT, MOVES } from './config.js';
import { attackBox, boxesOverlap, hurtBox } from './fighters.js';

const DT = 1 / 60;

/** Start an attack if the fighter can act; returns true when it started. */
export function tryAttack(fighter, kind) {
  if (fighter.state === 'ko' || fighter.state === 'win') return false;
  if (fighter.state === 'attack' || fighter.state === 'hit' || fighter.state === 'blockstun') return false;
  if (kind === 'special' && fighter.meter < FIGHT.specialMeterCost) return false;
  if (kind === 'special') fighter.meter -= FIGHT.specialMeterCost;
  fighter.state = 'attack';
  fighter.move = kind;
  fighter.moveFrame = 0;
  fighter.moveHasHit = false;
  fighter.vx = 0;
  return true;
}

function setState(fighter, state) {
  fighter.state = state;
  fighter.stateFrame = 0;
}

/**
 * Advance one fighter one tick. `pad` is its input pad, `foe` the other
 * fighter (for facing and push-apart), `fx` collects hit events to play out
 * (sparks, shake, hit-stop, sound) — this module never draws or plays audio.
 * Returns 'hit' | 'blocked' | 'whiff' | null for the attack resolution.
 */
export function stepFighter(fighter, foe, pad, fx) {
  fighter.stateFrame += 1;
  const away = fighter.facing === 1 ? pad.left : pad.right;
  const toward = fighter.facing === 1 ? pad.right : pad.left;

  // --- grounded states -------------------------------------------------
  if (fighter.state === 'idle' || fighter.state === 'walk' || fighter.state === 'crouch') {
    fighter.blocking = away || pad.down;
    fighter.crouching = pad.down && fighter.onGround;
    if (fighter.blocking && fighter.onGround) {
      if (fighter.state !== 'block') setState(fighter, 'block');
    } else if (fighter.crouching) {
      if (fighter.state !== 'crouch') setState(fighter, 'crouch');
    } else if (toward || (fighter.facing === -1 ? pad.left : pad.right)) {
      if (fighter.state !== 'walk') setState(fighter, 'walk');
      fighter.x += (toward ? 1 : -1) * FIGHT.walkSpeed * DT * fighter.facing;
      fighter.walkPhase += DT * 11;
    } else if (fighter.state !== 'idle') {
      setState(fighter, 'idle');
    }
    if (pad.upPressed && fighter.onGround) {
      fighter.vy = FIGHT.jumpVelocity;
      fighter.onGround = false;
      setState(fighter, 'jump');
      fighter.blocking = false;
      fighter.crouching = false;
    }
  } else if (fighter.state === 'block') {
    fighter.blocking = away || pad.down;
    fighter.crouching = pad.down && fighter.onGround;
    if (!fighter.blocking) setState(fighter, fighter.crouching ? 'crouch' : 'idle');
    if (pad.upPressed && fighter.onGround) {
      fighter.vy = FIGHT.jumpVelocity;
      fighter.onGround = false;
      setState(fighter, 'jump');
      fighter.blocking = false;
    }
  } else if (fighter.state === 'jump') {
    fighter.blocking = false;
    const dir = (pad.right ? 1 : 0) - (pad.left ? 1 : 0);
    fighter.x += dir * FIGHT.walkSpeed * 0.8 * DT;
  } else if (fighter.state === 'attack') {
    fighter.moveFrame += 1;
    const move = MOVES[fighter.move];
    const total = move.startup + move.active + move.recovery;
    // A heavy carries the fighter a step forward during its startup.
    if (fighter.move === 'heavy' && fighter.moveFrame <= move.startup) {
      fighter.x += fighter.facing * 55 * DT;
    }
    if (fighter.moveFrame >= total) {
      if (!fighter.moveHasHit) fighter.attackWhiffed = true;
      fighter.move = null;
      setState(fighter, 'idle');
    }
  } else if (fighter.state === 'hit' || fighter.state === 'blockstun') {
    const stun = fighter.state === 'hit' ? fighter.hitstunFrames : fighter.blockstunFrames;
    if (fighter.stateFrame >= stun) setState(fighter, 'idle');
  }

  // --- attacks requested this tick (grounded, not stunned) --------------
  if (fighter.onGround && (fighter.state === 'idle' || fighter.state === 'walk' || fighter.state === 'crouch' || fighter.state === 'block')) {
    if (pad.jabPressed) tryAttack(fighter, 'jab');
    else if (pad.heavyPressed) tryAttack(fighter, 'heavy');
    else if (pad.specialPressed) tryAttack(fighter, 'special');
  }

  // --- vertical physics -------------------------------------------------
  if (!fighter.onGround) {
    fighter.vy += FIGHT.gravity * DT;
    fighter.y += fighter.vy * DT;
    if (fighter.y >= ARENA.floorTop) {
      fighter.y = ARENA.floorTop;
      fighter.vy = 0;
      fighter.onGround = true;
      fighter.landFrame = 3;
      if (fighter.state === 'jump') setState(fighter, 'idle');
    }
  }
  if (fighter.landFrame > 0) fighter.landFrame -= 1;

  // --- keep inside the arena and out of the foe -------------------------
  fighter.x = Math.max(ARENA.left, Math.min(ARENA.right, fighter.x));
  const minGap = (fighter.def.width + foe.def.width) / 2 - 6;
  const gap = (foe.x - fighter.x) * fighter.facing;
  if (foe.state !== 'ko' && gap < minGap && gap > -minGap) {
    fighter.x -= fighter.facing * (minGap - gap) / 2;
  }

  // --- facing: always square up to the foe while free to act ------------
  if (fighter.state !== 'attack' && fighter.state !== 'hit' && fighter.state !== 'blockstun' && fighter.state !== 'ko') {
    fighter.facing = foe.x >= fighter.x ? 1 : -1;
  }

  // --- attack resolution -------------------------------------------------
  const box = attackBox(fighter);
  if (box && !fighter.moveHasHit && foe.state !== 'ko') {
    const hurt = hurtBox(foe);
    if (boxesOverlap(box, hurt)) {
      fighter.moveHasHit = true;
      return resolveHit(fighter, foe, box.move, fx);
    }
  }
  return null;
}

/** Apply one landed swing: damage or chip, stun, knockback, meter, effects. */
function resolveHit(attacker, defender, kind, fx) {
  const move = MOVES[kind];
  const blocked = defender.blocking && defender.onGround && defender.state !== 'hit';
  const hitX = defender.x - defender.facing * (defender.def.width / 2);
  const hitY = defender.y - defender.def.height * 0.62;
  if (blocked) {
    const chip = FIGHT.chipDamage[kind];
    defender.hp = Math.max(0, defender.hp - chip);
    defender.state = 'blockstun';
    defender.stateFrame = 0;
    defender.blockstunFrames = move.blockstun;
    defender.x += attacker.facing * move.knockback * 0.35 * DT * 60;
    attacker.meter = Math.min(FIGHT.maxMeter, attacker.meter + 4);
    fx.push({ type: 'blocked', x: hitX, y: hitY, kind, attacker, defender });
    return 'blocked';
  }
  defender.hp = Math.max(0, defender.hp - move.damage);
  defender.state = 'hit';
  defender.stateFrame = 0;
  defender.hitstunFrames = move.hitstun;
  defender.vx = 0;
  defender.x += attacker.facing * move.knockback * DT * 60;
  defender.blocking = false;
  attacker.meter = Math.min(FIGHT.maxMeter, attacker.meter + move.damage);
  defender.meter = Math.min(FIGHT.maxMeter, defender.meter + move.damage / 2);
  if (kind === 'special') {
    // A special launches the foe: a short pop-up that reads as a juggle.
    defender.vy = -430;
    defender.onGround = false;
    defender.state = 'hit';
  }
  fx.push({ type: 'hit', x: hitX, y: hitY, kind, attacker, defender, damage: move.damage });
  return 'hit';
}

/** Reset both fighters for a new round, keeping their round wins. */
export function resetRound(a, b) {
  for (const [fighter, x, facing] of [[a, 420, 1], [b, 860, -1]]) {
    fighter.x = x;
    fighter.y = ARENA.floorTop;
    fighter.vx = 0;
    fighter.vy = 0;
    fighter.facing = facing;
    fighter.onGround = true;
    fighter.hp = FIGHT.maxHealth;
    fighter.meter = 0;
    fighter.state = 'idle';
    fighter.stateFrame = 0;
    fighter.move = null;
    fighter.moveFrame = 0;
    fighter.moveHasHit = false;
    fighter.blocking = false;
    fighter.crouching = false;
    fighter.attackWhiffed = false;
  }
}
