// Ember & Tide — everything drawn. Fighters are procedural vector figures:
// each pose (idle, walk, jump, block, each attack, hit, KO, win) is a set of
// limb angles computed from the fighter's state, so the two silhouettes stay
// distinct at a glance and the HUD, banners and screens read in one look.
import { FIGHT, VIEW } from './config.js';
import { MOVES } from './config.js';
import { drawStage } from './stage.js';
import { shakeOffset } from './particles.js';

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

/** How far the striking arm is extended, 0..1, across the move's phases. */
function attackExtension(fighter) {
  if (fighter.state !== 'attack' || !fighter.move) return 0;
  const move = MOVES[fighter.move];
  const f = fighter.moveFrame;
  if (f < move.startup) return 0.25 * (f / move.startup);
  if (f < move.startup + move.active) return 1;
  const rec = (f - move.startup - move.active) / move.recovery;
  return Math.max(0, 1 - rec);
}

function drawFighter(ctx, f, t) {
  const p = f.def.palette;
  const h = f.def.height;
  const crouch = f.state === 'crouch' || f.state === 'block';
  const bodyH = crouch ? f.def.crouchHeight : h;
  const bob = f.state === 'idle' ? Math.sin(t * 3 + f.x * 0.01) * 2 : 0;
  const lean = f.state === 'hit' ? -0.22 : f.state === 'block' ? -0.08 : f.state === 'attack' && f.move === 'heavy' ? 0.12 : 0;
  const ext = attackExtension(f);

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);

  // Contact shadow.
  ctx.fillStyle = 'rgba(10, 5, 5, 0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 52, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.state === 'ko') {
    drawDown(ctx, f, p);
    ctx.restore();
    return;
  }

  ctx.rotate(lean);
  ctx.translate(0, -bob);

  const hipY = -bodyH * 0.42;
  const shoulderY = -bodyH * 0.82;
  const headY = -bodyH * 0.94;
  const isKira = f.def.id === 'kira';
  const torsoW = isKira ? 48 : 36;
  const legLen = bodyH * 0.42;

  // --- legs -------------------------------------------------------------
  const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
  const jumpTuck = f.state === 'jump' ? 16 : 0;
  const crouchBend = crouch ? 12 : 0;
  // Back leg.
  limb(ctx, -6, hipY, -16 - walkSwing * 0.4, -jumpTuck - crouchBend * 0.4, 13, p.boot);
  // Front leg.
  limb(ctx, 6, hipY, 16 + walkSwing * 0.4, -jumpTuck - crouchBend * 0.4, 13, p.boot);

  // --- torso ------------------------------------------------------------
  ctx.fillStyle = p.gi;
  rr(ctx, -torsoW / 2, shoulderY, torsoW, hipY - shoulderY + 6, 10);
  // Belt / trim.
  ctx.fillStyle = p.trim;
  ctx.fillRect(-torsoW / 2, hipY - 8, torsoW, 6);
  // Chest shading.
  ctx.fillStyle = p.giDark;
  rr(ctx, -torsoW / 2, shoulderY, 8, hipY - shoulderY + 6, 4);

  // --- back arm (guard) --------------------------------------------------
  const guardY = shoulderY + 14;
  limb(ctx, -torsoW / 2 + 4, guardY, -torsoW / 2 - 6, guardY + 18, 11, p.giDark);
  ctx.fillStyle = p.glove;
  ctx.beginPath();
  ctx.arc(-torsoW / 2 - 6, guardY + 18, isKira ? 12 : 9, 0, Math.PI * 2);
  ctx.fill();

  // --- head --------------------------------------------------------------
  ctx.fillStyle = p.skin;
  ctx.beginPath();
  ctx.arc(2, headY, isKira ? 17 : 15, 0, Math.PI * 2);
  ctx.fill();
  // Hair: Kira's spikes, Raka's tied-back topknot + headband tails.
  ctx.fillStyle = p.hair;
  if (isKira) {
    ctx.beginPath();
    ctx.moveTo(-14, headY - 6);
    ctx.lineTo(-20, headY - 26);
    ctx.lineTo(-8, headY - 16);
    ctx.lineTo(-2, headY - 30);
    ctx.lineTo(6, headY - 16);
    ctx.lineTo(14, headY - 26);
    ctx.lineTo(16, headY - 8);
    ctx.lineTo(10, headY - 12);
    ctx.lineTo(-6, headY - 12);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(2, headY - 4, 14, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-4, headY - 22, 10, 8);
    // Headband + tails fluttering behind.
    ctx.fillStyle = p.trim;
    ctx.fillRect(-13, headY - 10, 30, 5);
    const flutter = Math.sin(t * 5) * 4;
    ctx.beginPath();
    ctx.moveTo(-13, headY - 8);
    ctx.lineTo(-30, headY - 4 + flutter);
    ctx.lineTo(-28, headY + 4 + flutter);
    ctx.lineTo(-13, headY - 2);
    ctx.closePath();
    ctx.fill();
  }
  // Eye.
  ctx.fillStyle = '#1a0d08';
  ctx.fillRect(8, headY - 3, 4, 3);

  // --- front arm: the striking arm ---------------------------------------
  const shoulderX = torsoW / 2 - 4;
  if (f.state === 'win') {
    // Victory pose: fist pumped high.
    limb(ctx, shoulderX, guardY, shoulderX + 14, guardY - 46, 11, p.gi);
    ctx.fillStyle = p.glove;
    ctx.beginPath();
    ctx.arc(shoulderX + 14, guardY - 50, isKira ? 13 : 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'block') {
    // Both forearms crossed in front of the face.
    limb(ctx, shoulderX, guardY, shoulderX + 16, guardY - 6, 11, p.gi);
    ctx.fillStyle = p.glove;
    ctx.beginPath();
    ctx.arc(shoulderX + 18, guardY - 6, isKira ? 12 : 9, 0, Math.PI * 2);
    ctx.fill();
    // Block flash.
    ctx.strokeStyle = 'rgba(160, 220, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(shoulderX + 22, guardY - 14, 26, -1.2, 1.2);
    ctx.stroke();
  } else if (f.state === 'attack' && f.move === 'special' && isKira) {
    // Rising Flame: uppercut, fist driving up with a flame arc.
    const up = ext * 64;
    limb(ctx, shoulderX, guardY, shoulderX + 18, guardY - 26 - up, 12, p.gi);
    ctx.fillStyle = p.glove;
    ctx.beginPath();
    ctx.arc(shoulderX + 18, guardY - 30 - up, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(255, ${140 + Math.floor(ext * 80)}, 60, ${0.35 + ext * 0.5})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(shoulderX + 18, guardY - 34 - up, 26 + ext * 14, Math.PI * 0.9, Math.PI * 2.1);
    ctx.stroke();
  } else if (f.state === 'attack' && f.move === 'special' && !isKira) {
    // Whirlpool Spin: blade sweeps a full circle around Raka.
    ctx.strokeStyle = 'rgba(124, 231, 244, 0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -bodyH * 0.55, 62 + ext * 18, -0.6 + ext * 4.5, 0.9 + ext * 4.5);
    ctx.stroke();
    limb(ctx, shoulderX, guardY, shoulderX + 30 * ext, guardY + 4, 11, p.gi);
    drawBlade(ctx, shoulderX + 34 * ext, guardY + 4, 52, p);
  } else if (f.state === 'attack' && f.move === 'heavy') {
    // Heavy: a big step-in swing; Raka's blade, Kira's haymaker fist.
    const reach = 34 + ext * 58;
    limb(ctx, shoulderX, guardY, shoulderX + reach * 0.7, guardY + 8, 12, p.gi);
    if (isKira) {
      ctx.fillStyle = p.glove;
      ctx.beginPath();
      ctx.arc(shoulderX + reach, guardY + 10, 15, 0, Math.PI * 2);
      ctx.fill();
    } else {
      drawBlade(ctx, shoulderX + reach * 0.7, guardY + 8, 66, p);
    }
  } else if (f.state === 'attack' && f.move === 'jab') {
    // Jab: a quick straight punch (or a short cut for Raka).
    const reach = 18 + ext * 46;
    limb(ctx, shoulderX, guardY, shoulderX + reach, guardY + 4, 11, p.gi);
    if (isKira) {
      ctx.fillStyle = p.glove;
      ctx.beginPath();
      ctx.arc(shoulderX + reach + 6, guardY + 4, 11, 0, Math.PI * 2);
      ctx.fill();
    } else {
      drawBlade(ctx, shoulderX + reach, guardY + 4, 40, p);
    }
  } else {
    // Guard: front fist up by the chin.
    limb(ctx, shoulderX, guardY, shoulderX + 10, guardY - 2, 11, p.gi);
    ctx.fillStyle = p.glove;
    ctx.beginPath();
    ctx.arc(shoulderX + 12, guardY - 4, isKira ? 12 : 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hit flash: a white blink on the first frames of being hit.
  if (f.state === 'hit' && f.stateFrame <= 3) {
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = '#ffffff';
    rr(ctx, -torsoW / 2, shoulderY, torsoW, hipY - shoulderY + 6, 10);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/** A fighter knocked out, lying flat on the floor. */
function drawDown(ctx, f, p) {
  const isKira = f.def.id === 'kira';
  ctx.rotate(0);
  ctx.translate(0, -14);
  // Body lying along the floor.
  ctx.fillStyle = p.gi;
  rr(ctx, -70, -16, 140, 30, 12);
  ctx.fillStyle = p.trim;
  ctx.fillRect(-8, -16, 8, 30);
  // Head at one end, X eyes.
  ctx.fillStyle = p.skin;
  ctx.beginPath();
  ctx.arc(78, -2, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.hair;
  ctx.beginPath();
  ctx.arc(80, -8, 13, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#1a0d08';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(74, -6);
  ctx.lineTo(80, 0);
  ctx.moveTo(80, -6);
  ctx.lineTo(74, 0);
  ctx.stroke();
  // Legs and boots.
  limb(ctx, -66, 2, -84, 8, 12, p.boot);
  limb(ctx, -66, 10, -82, 16, 12, p.boot);
  void isKira;
}

/** Raka's blade: a slim steel edge from the hand. */
function drawBlade(ctx, x, y, len, p) {
  ctx.strokeStyle = '#dfeef2';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + len, y - 6);
  ctx.stroke();
  ctx.strokeStyle = p.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + len * 0.5, y - 3);
  ctx.stroke();
  ctx.fillStyle = p.glove;
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, Math.PI * 2);
  ctx.fill();
}

// ---------------------------------------------------------------------------
// HUD, particles, banners, screens
// ---------------------------------------------------------------------------

function healthBar(ctx, x, y, w, h, hp, max, flip, color, ghostHp) {
  ctx.fillStyle = 'rgba(10, 6, 10, 0.75)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  // Ghost (recently lost health) drains after the red bar.
  const ghostW = (ghostHp / max) * w;
  const hpW = (hp / max) * w;
  ctx.fillStyle = '#e8e2d0';
  if (flip) ctx.fillRect(x + w - ghostW, y, ghostW, h);
  else ctx.fillRect(x, y, ghostW, h);
  ctx.fillStyle = color;
  if (flip) ctx.fillRect(x + w - hpW, y, hpW, h);
  else ctx.fillRect(x, y, hpW, h);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x, y, w, 3);
}

function meterBar(ctx, x, y, w, h, meter, max, flip, color) {
  ctx.fillStyle = 'rgba(10, 6, 10, 0.75)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  const mw = (meter / max) * w;
  ctx.fillStyle = meter >= 50 ? color : 'rgba(120, 120, 120, 0.9)';
  if (flip) ctx.fillRect(x + w - mw, y, mw, h);
  else ctx.fillRect(x, y, mw, h);
}

function roundPips(ctx, x, y, won, color) {
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < won ? color : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(x + i * 22, y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

export function drawHUD(ctx, game) {
  const { p1, p2 } = game;
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  // Names.
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.fillText(`${p1.def.name} — ${p1.def.title}`, 40, 44);
  ctx.textAlign = 'right';
  ctx.fillText(`${p2.def.title} — ${p2.def.name}`, 1240, 44);
  // Health bars.
  healthBar(ctx, 40, 56, 480, 22, p1.hp, FIGHT.maxHealth, false, '#ff5a3c', p1.ghostHp);
  healthBar(ctx, 760, 56, 480, 22, p2.hp, FIGHT.maxHealth, true, '#37c8e8', p2.ghostHp);
  // Round pips.
  roundPips(ctx, 44, 96, p1.roundsWon, '#ff9a3c');
  roundPips(ctx, 1196, 96, p2.roundsWon, '#4fd8e8');
  // Meter bars (special ready at half).
  meterBar(ctx, 40, 84, 200, 10, p1.meter, FIGHT.maxMeter, false, '#ffb347');
  meterBar(ctx, 1040, 84, 200, 10, p2.meter, FIGHT.maxMeter, true, '#7ce7f4');
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = p1.meter >= 50 ? '#ffb347' : 'rgba(255,255,255,0.55)';
  ctx.textAlign = 'left';
  ctx.fillText(p1.meter >= 50 ? 'SPECIAL READY  [H]' : 'METER', 246, 93);
  ctx.fillStyle = p2.meter >= 50 ? '#7ce7f4' : 'rgba(255,255,255,0.55)';
  ctx.textAlign = 'right';
  ctx.fillText(p2.meter >= 50 ? '[L]  SPECIAL READY' : 'METER', 1034, 93);
  // Timer.
  ctx.fillStyle = '#1d1533';
  ctx.beginPath();
  ctx.arc(640, 74, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ff9a3c';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(game.timer))), 640, 84);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(`ROUND ${game.round}`, 640, 126);
  ctx.restore();
}

function drawParticles(ctx, particles) {
  ctx.save();
  for (const e of particles.embers) {
    ctx.fillStyle = e.warm ? 'rgba(255, 170, 90, 0.5)' : 'rgba(124, 231, 244, 0.4)';
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const d of particles.dust) {
    ctx.fillStyle = `rgba(200, 170, 140, ${0.35 * (1 - d.age / d.life)})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.size * (1 + d.age), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of particles.sparks) {
    const a = 1 - s.age / s.life;
    ctx.strokeStyle = s.color;
    ctx.globalAlpha = a;
    ctx.lineWidth = s.size;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const n of particles.numbers) {
    ctx.globalAlpha = 1 - n.age / n.life;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = n.color;
    ctx.fillText(n.text, n.x, n.y);
  }
  ctx.restore();
}

function bigText(ctx, text, y, size, color, outline = '#1d1533') {
  ctx.save();
  ctx.font = `900 ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 8;
  ctx.strokeStyle = outline;
  ctx.strokeText(text, 640, y);
  ctx.fillStyle = color;
  ctx.fillText(text, 640, y);
  ctx.restore();
}

function drawTitle(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 10, 26, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  bigText(ctx, 'EMBER & TIDE', 210, 84, '#ffb347');
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('A TWO-PLAYER FIGHTING ARENA', 640, 256);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('First to 2 rounds takes the match. Block by holding away —', 640, 470);
  ctx.fillText('or down. Specials need half a meter.', 640, 498);
  ctx.font = 'bold 24px system-ui, sans-serif';
  const blink = Math.sin(game.time * 4) > 0 ? 1 : 0.35;
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffd98c';
  ctx.fillText('PRESS  1  —  TWO PLAYERS      PRESS  2  —  VS CPU', 640, 560);
  ctx.globalAlpha = 1;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('P1  A/D move · W jump · S block · F jab · G heavy · H special', 640, 606);
  ctx.fillText('P2  ←/→ move · ↑ jump · ↓ block · J jab · K heavy · L special', 640, 632);
  ctx.restore();
}

function drawWinner(ctx, game) {
  const winner = game.winner;
  ctx.save();
  ctx.fillStyle = 'rgba(20, 10, 26, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  bigText(ctx, `${winner.def.name} WINS`, 250, 76, winner.def.id === 'kira' ? '#ff9a3c' : '#4fd8e8');
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${winner.def.title} takes the match ${game.p1.roundsWon} – ${game.p2.roundsWon}`, 640, 300);
  const blink = Math.sin(game.time * 4) > 0 ? 1 : 0.35;
  ctx.globalAlpha = blink;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#ffd98c';
  ctx.fillText('PRESS  R  —  REMATCH      PRESS  T  —  TITLE', 640, 360);
  ctx.restore();
}

/** Draw one frame of the whole game. `game` is the state object from main.js. */
export function render(ctx, game) {
  const off = shakeOffset(game.particles);
  ctx.save();
  ctx.translate(off.x, off.y);
  // Stage, fighters, particles.
  drawStage(ctx, game.time);
  drawFighter(ctx, game.p1, game.time);
  drawFighter(ctx, game.p2, game.time);
  drawParticles(ctx, game.particles);
  ctx.restore();

  if (game.screen === 'title') {
    drawTitle(ctx, game);
    return;
  }
  drawHUD(ctx, game);
  if (game.banner) {
    const a = game.bannerT < 0.15 ? game.bannerT / 0.15 : game.bannerT > game.bannerDuration - 0.3 ? Math.max(0, (game.bannerDuration - game.bannerT) / 0.3) : 1;
    ctx.save();
    ctx.globalAlpha = a;
    bigText(ctx, game.banner, 340, 72, game.bannerColor || '#ffd98c');
    if (game.bannerSub) {
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(game.bannerSub, 640, 384);
    }
    ctx.restore();
  }
  if (game.screen === 'matchEnd') drawWinner(ctx, game);
}

