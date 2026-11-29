// Ember & Tide — staged screenshot scenes. Each scene builds a frame the
// game itself can produce, from its own states, and renders it through the
// real renderer: a face-off, a mid-combo hit, a KO, and the match-winner
// screen. The query is ?shot=cover|clash|ko|winner.
import { FIGHT } from './config.js';
import { resetRound } from './combat.js';
import { MOVES } from './config.js';
import { addShake, spawnDamageNumber, spawnDust, spawnSparks, stepParticles } from './particles.js';

function settleParticles(game, frames = 6) {
  for (let i = 0; i < frames; i += 1) stepParticles(game.particles, 1 / 60);
}

/** Put `game` into the named scene and return the screen to draw over it. */
export function stageShot(name, game) {
  game.mode = '2p';
  if (name === 'clash') {
    // Mid-combo: Kira's heavy is connecting with Raka, sparks in the air,
    // Raka already hurt, Kira's meter nearly charged.
    resetRound(game.p1, game.p2);
    game.round = 1;
    game.timer = 47;
    game.screen = 'fight';
    game.p1.x = 380;
    game.p2.x = 510;
    game.p1.state = 'attack';
    game.p1.move = 'heavy';
    game.p1.moveFrame = MOVES.heavy.startup + 1;
    game.p1.meter = 62;
    game.p2.state = 'hit';
    game.p2.stateFrame = 2;
    game.p2.hitstunFrames = MOVES.heavy.hitstun;
    game.p2.hp = 61;
    game.p2.ghostHp = 74;
    game.p2.meter = 28;
    game.p1.hp = 100;
    game.p1.ghostHp = 100;
    spawnSparks(game.particles, 488, 480, game.p1.def.palette.accent, 22, 1.2);
    spawnDamageNumber(game.particles, 488, 420, '-12', '#ffffff');
    spawnDust(game.particles, 510, 618, 5);
    addShake(game.particles, 5, 0.15);
    settleParticles(game);
    return;
  }
  if (name === 'ko') {
    // The round-ending blow: Raka down, Kira in her win pose, K.O. banner.
    resetRound(game.p1, game.p2);
    game.round = 1;
    game.timer = 12;
    game.screen = 'roundEnd';
    game.p1.x = 400;
    game.p2.x = 560;
    game.p1.state = 'win';
    game.p1.hp = 34;
    game.p1.ghostHp = 34;
    game.p1.meter = 20;
    game.p1.roundsWon = 1;
    game.p2.state = 'ko';
    game.p2.hp = 0;
    game.p2.ghostHp = 0;
    game.p2.meter = 45;
    game.banner = 'K.O.!';
    game.bannerSub = 'KIRA takes round 1';
    game.bannerColor = '#ff9a3c';
    game.bannerT = 0.8;
    game.bannerDuration = 2.2;
    spawnSparks(game.particles, 560, 560, '#ffd98c', 22, 1.3);
    spawnDust(game.particles, 560, 618, 8);
    settleParticles(game);
    return;
  }
  if (name === 'winner') {
    // The match is over: Kira wins 2–0, Raka down, winner screen up.
    resetRound(game.p1, game.p2);
    game.round = 2;
    game.timer = 31;
    game.screen = 'matchEnd';
    game.p1.x = 400;
    game.p2.x = 560;
    game.p1.state = 'win';
    game.p1.hp = 58;
    game.p1.ghostHp = 58;
    game.p1.roundsWon = 2;
    game.p2.state = 'ko';
    game.p2.hp = 0;
    game.p2.ghostHp = 0;
    game.p2.roundsWon = 0;
    game.winner = game.p1;
    settleParticles(game);
    return;
  }
  // Default: the cover — round 1, FIGHT! banner, both fighters fresh and
  // squared up at centre stage, meters building.
  resetRound(game.p1, game.p2);
  game.round = 1;
  game.timer = 60;
  game.screen = 'fight';
  game.p1.x = 480;
  game.p2.x = 800;
  game.p1.meter = 34;
  game.p2.meter = 22;
  game.banner = 'FIGHT!';
  game.bannerSub = null;
  game.bannerColor = '#ff5a3c';
  game.bannerT = 0.3;
  game.bannerDuration = 0.7;
  settleParticles(game);
}
