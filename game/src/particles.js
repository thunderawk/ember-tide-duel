// Ember & Tide — particles and screen shake. Sparks, dust, floating damage
// numbers and the ember motes that drift over the stage. Nothing here knows
// about the fight rules; combat pushes events in, the renderer draws them.
export function makeParticles() {
  return {
    sparks: [],
    dust: [],
    numbers: [],
    embers: [],
    shake: 0,
    shakeTime: 0,
  };
}

/** A burst of hit sparks at (x, y), coloured by the attacker's palette. */
export function spawnSparks(p, x, y, color, count, power = 1) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (140 + Math.random() * 420) * power;
    p.sparks.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      life: 0.28 + Math.random() * 0.22,
      age: 0,
      size: 2 + Math.random() * 3.5,
      color,
    });
  }
}

/** A puff of dust at the fighter's feet (landing, walking, heavy swings). */
export function spawnDust(p, x, y, count = 6) {
  for (let i = 0; i < count; i += 1) {
    p.dust.push({
      x: x + (Math.random() - 0.5) * 36,
      y: y - Math.random() * 6,
      vx: (Math.random() - 0.5) * 90,
      vy: -20 - Math.random() * 50,
      life: 0.5 + Math.random() * 0.3,
      age: 0,
      size: 4 + Math.random() * 7,
    });
  }
}

/** A floating damage number that rises and fades. */
export function spawnDamageNumber(p, x, y, text, color) {
  p.numbers.push({ x, y, text, color, life: 0.8, age: 0 });
}

/** Start a screen shake of `power` pixels for `seconds`. */
export function addShake(p, power, seconds) {
  p.shake = Math.max(p.shake, power);
  p.shakeTime = Math.max(p.shakeTime, seconds);
}

/** Advance all particles one tick. */
export function stepParticles(p, dt) {
  for (const list of [p.sparks, p.dust, p.numbers]) {
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const it = list[i];
      it.age += dt;
      if (it.age >= it.life) {
        list.splice(i, 1);
        continue;
      }
      if (it.vx !== undefined) {
        it.vy += 900 * dt;
        it.x += it.vx * dt;
        it.y += it.vy * dt;
      }
      if (it.text !== undefined) it.y -= 55 * dt;
    }
  }
  if (p.shakeTime > 0) {
    p.shakeTime -= dt;
    if (p.shakeTime <= 0) p.shake = 0;
  }
  // Ambient embers drift up over the stage forever; keep the count steady.
  while (p.embers.length < 26) {
    p.embers.push({
      x: Math.random() * 1280,
      y: 300 + Math.random() * 320,
      vy: -(12 + Math.random() * 26),
      drift: Math.random() * Math.PI * 2,
      size: 1.5 + Math.random() * 2.5,
      warm: Math.random() < 0.6,
    });
  }
  for (const e of p.embers) {
    e.y += e.vy * dt;
    e.drift += dt;
    e.x += Math.sin(e.drift) * 12 * dt;
    if (e.y < 250) {
      e.y = 620;
      e.x = Math.random() * 1280;
    }
  }
}

/** The current shake offset, or 0 when the screen is still. */
export function shakeOffset(p) {
  if (p.shake <= 0) return { x: 0, y: 0 };
  return {
    x: (Math.random() - 0.5) * 2 * p.shake,
    y: (Math.random() - 0.5) * 2 * p.shake,
  };
}
