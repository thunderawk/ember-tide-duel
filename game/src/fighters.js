// Ember & Tide — the two fighters. Original characters, each with a distinct
// silhouette, palette and reach: Kira is a bulky brawler whose fists hit hard
// up close, Raka is a tall blade-fighter who wins at range but recovers
// slower. The move tables here are the match-up: reach is per fighter, the
// timing and damage come from MOVES in config.js.
import { FIGHT, MOVES } from './config.js';

export const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'Ember Fist',
    // Bulky silhouette: wide shoulders, short legs, big gloves.
    height: 168,
    width: 62,
    crouchHeight: 118,
    reach: { jab: 78, heavy: 100, special: 88 },
    palette: {
      skin: '#f2b183',
      skinShade: '#d98d5f',
      gi: '#c22e1f',
      giDark: '#8f1d12',
      trim: '#ff9a3c',
      accent: '#ffb347',
      hair: '#3a1c10',
      glove: '#7a1408',
      boot: '#4a2418',
    },
  },
  raka: {
    id: 'raka',
    name: 'RAKA',
    title: 'Tide Blade',
    // Tall, lean silhouette: long legs, long blade, headband tails.
    height: 192,
    width: 54,
    crouchHeight: 128,
    reach: { jab: 92, heavy: 128, special: 108 },
    palette: {
      skin: '#e8b98f',
      skinShade: '#c98f66',
      gi: '#0e6f7a',
      giDark: '#084b54',
      trim: '#4fd8e8',
      accent: '#7ce7f4',
      hair: '#12262e',
      glove: '#0a3a44',
      boot: '#0d2f38',
    },
  },
};

/** A fresh fighter state, standing on the floor at `x`, facing `facing`. */
export function makeFighter(def, x, facing) {
  return {
    def,
    x,
    y: 618, // feet on the floor
    vx: 0,
    vy: 0,
    facing,
    onGround: true,
    hp: FIGHT.maxHealth,
    meter: 0,
    roundsWon: 0,
    state: 'idle', // idle | walk | jump | crouch | block | attack | hit | blockstun | ko | win
    stateFrame: 0,
    move: null, // 'jab' | 'heavy' | 'special' while attacking
    moveFrame: 0,
    moveHasHit: false,
    blocking: false,
    crouching: false,
    attackWhiffed: false,
    // Render-only flourishes, never read by combat.
    walkPhase: 0,
    landFrame: 0,
  };
}

/** The attack box of a fighter mid-swing, in world coordinates, or null. */
export function attackBox(fighter) {
  if (fighter.state !== 'attack' || !fighter.move) return null;
  const move = MOVES[fighter.move];
  const f = fighter.moveFrame;
  if (f < move.startup || f >= move.startup + move.active) return null;
  const reach = fighter.def.reach[fighter.move];
  const height = fighter.state === 'crouch' ? fighter.def.crouchHeight : fighter.def.height;
  const front = fighter.x + fighter.facing * (fighter.def.width / 2);
  const x0 = fighter.facing === 1 ? front : front - reach;
  return {
    x: x0,
    y: fighter.y - height * 0.82,
    w: reach,
    h: height * 0.55,
    move: fighter.move,
  };
}

/** The hurt box of a fighter: the body an attack box must overlap. */
export function hurtBox(fighter) {
  const height = fighter.state === 'crouch' || fighter.state === 'block'
    ? fighter.def.crouchHeight
    : fighter.def.height;
  return {
    x: fighter.x - fighter.def.width / 2,
    y: fighter.y - height,
    w: fighter.def.width,
    h: height,
  };
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
