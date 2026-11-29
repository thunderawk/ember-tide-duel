// Ember & Tide — the stage. A dojo rooftop at dusk: a purple-to-ember sky,
// a low sun, layered mountain silhouettes, a torii gate, paper lanterns and
// a wooden floor. Painted flat and dark on purpose, so the fighters — the
// bright shapes in front of it — are never hard to read.
import { VIEW } from './config.js';

function sky(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.groundY);
  g.addColorStop(0, '#1d1533');
  g.addColorStop(0.45, '#4b2350');
  g.addColorStop(0.75, '#a03d3a');
  g.addColorStop(1, '#e07b3f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.groundY + 2);
  // Low sun with a soft halo.
  const halo = ctx.createRadialGradient(640, 470, 10, 640, 470, 190);
  halo.addColorStop(0, 'rgba(255, 214, 140, 0.9)');
  halo.addColorStop(0.35, 'rgba(255, 150, 80, 0.45)');
  halo.addColorStop(1, 'rgba(255, 150, 80, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(380, 220, 520, 500);
  ctx.fillStyle = '#ffd98c';
  ctx.beginPath();
  ctx.arc(640, 470, 58, 0, Math.PI * 2);
  ctx.fill();
  // A few early stars up high.
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (const [x, y, r] of [[120, 70, 1.6], [300, 42, 1.2], [520, 90, 1.4], [820, 56, 1.6], [1010, 84, 1.2], [1160, 48, 1.5], [220, 130, 1.1], [940, 130, 1.1]]) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function mountains(ctx) {
  ctx.fillStyle = '#3a2140';
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.lineTo(180, 380);
  ctx.lineTo(340, 500);
  ctx.lineTo(520, 360);
  ctx.lineTo(700, 505);
  ctx.lineTo(900, 390);
  ctx.lineTo(1080, 510);
  ctx.lineTo(1280, 400);
  ctx.lineTo(1280, 620);
  ctx.lineTo(0, 620);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c1830';
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.lineTo(240, 460);
  ctx.lineTo(480, 560);
  ctx.lineTo(760, 450);
  ctx.lineTo(1020, 560);
  ctx.lineTo(1280, 470);
  ctx.lineTo(1280, 620);
  ctx.lineTo(0, 620);
  ctx.closePath();
  ctx.fill();
}

function torii(ctx) {
  // A torii gate silhouette behind the fighters, centred on the sun.
  ctx.fillStyle = '#241226';
  ctx.fillRect(560, 430, 160, 16); // top lintel
  ctx.fillRect(575, 452, 130, 10); // second lintel
  ctx.fillRect(578, 462, 12, 156); // left pillar
  ctx.fillRect(690, 462, 12, 156); // right pillar
  ctx.fillRect(548, 424, 184, 8);
  // The gate's dark centre plaque.
  ctx.fillStyle = '#1a0d1d';
  ctx.fillRect(622, 452, 36, 46);
}

function lantern(ctx, x, y, sway) {
  ctx.save();
  ctx.translate(x + Math.sin(sway) * 3, y);
  ctx.strokeStyle = '#1a0d1d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(0, -14);
  ctx.stroke();
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
  glow.addColorStop(0, 'rgba(255, 170, 80, 0.55)');
  glow.addColorStop(1, 'rgba(255, 170, 80, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-46, -46, 92, 92);
  ctx.fillStyle = '#ff9a3c';
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd98c';
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#241226';
  ctx.fillRect(-15, -21, 30, 5);
  ctx.fillRect(-15, 16, 30, 5);
  ctx.restore();
}

function floor(ctx, t) {
  // Wooden planks with a warm reflection band under the fighters.
  const g = ctx.createLinearGradient(0, VIEW.groundY, 0, VIEW.height);
  g.addColorStop(0, '#5a3a26');
  g.addColorStop(0.25, '#4a2d1e');
  g.addColorStop(1, '#2e1a10');
  ctx.fillStyle = g;
  ctx.fillRect(0, VIEW.groundY, VIEW.width, VIEW.height - VIEW.groundY);
  ctx.fillStyle = 'rgba(255, 150, 80, 0.10)';
  ctx.fillRect(0, VIEW.groundY, VIEW.width, 10);
  ctx.strokeStyle = 'rgba(20, 10, 6, 0.55)';
  ctx.lineWidth = 2;
  for (let x = 80; x < VIEW.width; x += 160) {
    ctx.beginPath();
    ctx.moveTo(x, VIEW.groundY);
    ctx.lineTo(x, VIEW.height);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, VIEW.groundY + 46);
  ctx.lineTo(VIEW.width, VIEW.groundY + 46);
  ctx.stroke();
  // Soft contact shadows are drawn by the renderer under each fighter.
  void t;
}

export function drawStage(ctx, t) {
  sky(ctx);
  mountains(ctx);
  torii(ctx);
  lantern(ctx, 150, 330, t * 0.9);
  lantern(ctx, 1130, 330, t * 0.9 + 1.7);
  floor(ctx, t);
}
