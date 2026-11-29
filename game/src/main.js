// Ember & Tide — the game loop and the match flow. Title → round intro →
// fight → round end → next round or match end. Fixed 60 Hz ticks, hit-stop
// freezes the fight for a beat on every landed blow, and the ghost health
// bars drain a moment after the red ones.
import { FIGHT, VIEW } from './config.js';
import { FIGHTERS, makeFighter } from './fighters.js';
import { attachKeyboard, endTickInput, makeInput, pollInput } from './input.js';
import { resetRound, stepFighter } from './combat.js';
import { MOVES } from './config.js';
import { makeAI, stepAI } from './ai.js';
import { addShake, makeParticles, spawnDamageNumber, spawnDust, spawnSparks, stepParticles } from './particles.js';
import { makeAudio, sfx } from './audio.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const DT = 1 / 60;

function makeGame() {
  const p1 = makeFighter(FIGHTERS.kira, 420, 1);
  const p2 = makeFighter(FIGHTERS.raka, 860, -1);
  p1.ghostHp = FIGHT.maxHealth;
  p2.ghostHp = FIGHT.maxHealth;
  return {
    screen: 'title', // title | intro | fight | roundEnd | matchEnd
    mode: null, // '2p' | 'cpu'
    p1,
    p2,
    round: 1,
    timer: FIGHT.roundTimeSeconds,
    time: 0,
    screenTimer: 0,
    banner: null,
    bannerSub: null,
    bannerColor: '#ffd98c',
    bannerT: 0,
    bannerDuration: 0,
    hitStop: 0,
    particles: makeParticles(),
    input: makeInput(),
    ai: makeAI(),
    audio: makeAudio(),
    winner: null,
    shotName: null,
  };
}

function showBanner(game, text, sub, color, duration) {
  game.banner = text;
  game.bannerSub = sub || null;
  game.bannerColor = color || '#ffd98c';
  game.bannerT = 0;
  game.bannerDuration = duration;
}

function startMatch(game, mode) {
  game.mode = mode;
  game.p1.roundsWon = 0;
  game.p2.roundsWon = 0;
  game.round = 1;
  game.winner = null;
  startRound(game);
}

function startRound(game) {
  resetRound(game.p1, game.p2);
  game.p1.ghostHp = FIGHT.maxHealth;
  game.p2.ghostHp = FIGHT.maxHealth;
  game.timer = FIGHT.roundTimeSeconds;
  game.screen = 'intro';
  game.screenTimer = 0;
  showBanner(game, `ROUND ${game.round}`, `${game.p1.def.name}  vs  ${game.p2.def.name}`, '#ffd98c', 1.5);
}

function startFight(game) {
  game.screen = 'fight';
  showBanner(game, 'FIGHT!', null, '#ff5a3c', 0.7);
  sfx.roundBell(game.audio);
}

function endRound(game, winner) {
  game.screen = 'roundEnd';
  game.screenTimer = 0;
  game.banner = null;
  if (winner) {
    const loser = winner === game.p1 ? game.p2 : game.p1;
    loser.state = 'ko';
    loser.stateFrame = 0;
    winner.state = 'win';
    winner.stateFrame = 0;
    winner.roundsWon += 1;
    showBanner(game, 'K.O.!', `${winner.def.name} takes round ${game.round}`, winner.def.id === 'kira' ? '#ff9a3c' : '#4fd8e8', 2.2);
    sfx.ko(game.audio);
    addShake(game.particles, 10, 0.4);
    spawnSparks(game.particles, loser.x, loser.y - 90, '#ffd98c', 26, 1.4);
  } else {
    // A draw: nobody takes the round, it is fought again.
    showBanner(game, 'DRAW', 'The round is fought again', '#e8e2d0', 2.2);
  }
}

function endMatch(game, winner) {
  game.screen = 'matchEnd';
  game.winner = winner;
  game.banner = null;
  winner.state = 'win';
  const loser = winner === game.p1 ? game.p2 : game.p1;
  loser.state = 'ko';
}

function playHitEffects(game, event) {
  const { x, y, kind, attacker, defender } = event;
  const move = MOVES[kind];
  const color = attacker.def.palette.accent;
  if (event.type === 'hit') {
    spawnSparks(game.particles, x, y, color, kind === 'jab' ? 10 : kind === 'heavy' ? 18 : 26, kind === 'special' ? 1.4 : 1);
    spawnDamageNumber(game.particles, x, y - 46, `-${event.damage}`, '#ffffff');
    addShake(game.particles, move.shake, 0.18);
    game.hitStop = move.hitStop;
    if (kind === 'jab') sfx.jabHit(game.audio);
    else if (kind === 'heavy') sfx.heavyHit(game.audio);
    else sfx.specialHit(game.audio);
    if (kind !== 'jab') spawnDust(game.particles, defender.x, defender.y, 5);
  } else {
    spawnSparks(game.particles, x, y, '#a8dcff', 7, 0.7);
    addShake(game.particles, 2, 0.1);
    sfx.block(game.audio);
  }
}

/** One fixed tick of the whole game. */
function tick(game) {
  game.time += DT;
  pollInput(game.input);
  if (game.banner) {
    game.bannerT += DT;
    if (game.bannerT >= game.bannerDuration) game.banner = null;
  }
  // Ghost health drains toward real health.
  for (const f of [game.p1, game.p2]) {
    if (f.ghostHp > f.hp) f.ghostHp = Math.max(f.hp, f.ghostHp - DT * 30);
  }

  if (game.screen === 'title' || game.screen === 'matchEnd') {
    stepParticles(game.particles, DT);
    endTickInput(game.input);
    return;
  }

  if (game.screen === 'intro') {
    game.screenTimer += DT;
    if (game.screenTimer >= 1.5) startFight(game);
    stepParticles(game.particles, DT);
    endTickInput(game.input);
    return;
  }

  if (game.screen === 'roundEnd') {
    game.screenTimer += DT;
    stepParticles(game.particles, DT);
    if (game.screenTimer >= 2.2) {
      const winner = game.p1.roundsWon >= FIGHT.roundsToWin ? game.p1
        : game.p2.roundsWon >= FIGHT.roundsToWin ? game.p2 : null;
      if (winner) endMatch(game, winner);
      else {
        game.round += 1;
        startRound(game);
      }
    }
    endTickInput(game.input);
    return;
  }

  // screen === 'fight'
  if (game.hitStop > 0) {
    game.hitStop -= 1;
    stepParticles(game.particles, DT * 0.4);
    endTickInput(game.input);
    return;
  }

  game.timer -= DT;
  const fx = [];
  const prev1 = game.p1.state;
  const prev2 = game.p2.state;
  if (game.mode === 'cpu') stepAI(game.ai, game.p2, game.p1, game.input.p2, DT);
  stepFighter(game.p1, game.p2, game.input.p1, fx);
  stepFighter(game.p2, game.p1, game.input.p2, fx);
  for (const event of fx) playHitEffects(game, event);
  // Swing and jump sounds on the state change into the move.
  for (const [fighter, prev] of [[game.p1, prev1], [game.p2, prev2]]) {
    if (fighter.state === 'attack' && prev !== 'attack' && fighter.moveFrame <= 1) sfx.swing(game.audio);
    if (fighter.state === 'jump' && prev !== 'jump') {
      sfx.jump(game.audio);
      spawnDust(game.particles, fighter.x, fighter.y, 4);
    }
    if (fighter.landFrame === 3 && fighter.onGround) spawnDust(game.particles, fighter.x, fighter.y, 4);
  }
  stepParticles(game.particles, DT);

  // Round end: KO or the clock.
  if (game.p1.hp <= 0 && game.p2.hp <= 0) endRound(game, null);
  else if (game.p1.hp <= 0) endRound(game, game.p2);
  else if (game.p2.hp <= 0) endRound(game, game.p1);
  else if (game.timer <= 0) {
    if (game.p1.hp === game.p2.hp) endRound(game, null);
    else endRound(game, game.p1.hp > game.p2.hp ? game.p1 : game.p2);
  }
  endTickInput(game.input);
}

function onKey(game, code) {
  if (game.screen === 'title') {
    if (code === 'Digit1') startMatch(game, '2p');
    else if (code === 'Digit2') startMatch(game, 'cpu');
  } else if (game.screen === 'matchEnd') {
    if (code === 'KeyR') startMatch(game, game.mode);
    else if (code === 'KeyT') {
      game.screen = 'title';
      game.mode = null;
      resetRound(game.p1, game.p2);
      game.p1.roundsWon = 0;
      game.p2.roundsWon = 0;
    }
  }
}

export function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const game = makeGame();
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  attachKeyboard(game.input, (code) => onKey(game, code));

  if (shot) {
    // A staged screenshot: build the frame from the game's own states,
    // render it once, and tell the screenshot helper the frame is ready.
    stageShot(shot, game);
    game.shotName = shot;
    render(ctx, game);
    window.__shotDone = true;
    return game;
  }

  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += elapsed;
    let steps = 0;
    while (acc >= DT && steps < 5) {
      tick(game);
      acc -= DT;
      steps += 1;
    }
    render(ctx, game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return game;
}

// Exposed for the play-test harness: the live game object.
window.__emberTide = null;
document.addEventListener('DOMContentLoaded', () => {
  const game = boot();
  window.__emberTide = game;
});
