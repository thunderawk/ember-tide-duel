// Ember & Tide — arena duel: shared constants. One place for every number
// the fight is tuned from, so the match-up (reach, recovery, damage) is easy
// to read and to change without touching the fighters themselves.
export const VIEW = {
  width: 1280,
  height: 720,
  groundY: 618,
  wallLeft: 70,
  wallRight: 1210,
};

export const FIGHT = {
  roundTimeSeconds: 60,
  roundsToWin: 2,
  walkSpeed: 265,
  jumpVelocity: -860,
  gravity: 2500,
  maxHealth: 100,
  maxMeter: 100,
  specialMeterCost: 50,
  // Chip damage a blocked hit still deals, per move kind.
  chipDamage: { jab: 1, heavy: 2, special: 3 },
};

// Frame counts are in 60 fps ticks. Every move is a small table so the two
// fighters can differ in reach and recovery — the heart of the match-up.
export const MOVES = {
  jab: {
    label: 'jab',
    startup: 5,
    active: 3,
    recovery: 8,
    damage: 5,
    hitstun: 13,
    blockstun: 8,
    knockback: 60,
    hitStop: 4,
    shake: 2,
  },
  heavy: {
    label: 'heavy',
    startup: 14,
    active: 4,
    recovery: 18,
    damage: 12,
    hitstun: 20,
    blockstun: 13,
    knockback: 220,
    hitStop: 7,
    shake: 6,
  },
  special: {
    label: 'special',
    startup: 11,
    active: 7,
    recovery: 22,
    damage: 16,
    hitstun: 26,
    blockstun: 16,
    knockback: 300,
    hitStop: 9,
    shake: 9,
  },
};

// The arena floor the fighters stand on, in world coordinates.
export const ARENA = {
  left: 70,
  right: 1210,
  floorTop: 618,
};
