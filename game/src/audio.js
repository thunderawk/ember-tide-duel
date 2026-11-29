// Ember & Tide — synthesized sound effects. No audio files: every sound is
// a short WebAudio patch (noise burst, sine thump, filtered sweep), built on
// first use so the page stays silent until the player presses a key.
export function makeAudio() {
  return { ctx: null, enabled: true };
}

function ensureCtx(audio) {
  if (!audio.ctx) {
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      audio.ctx = new Ctor();
    } catch {
      audio.ctx = null;
    }
  }
  if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
  return audio.ctx;
}

function noiseBuffer(ctx, seconds) {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** A short filtered noise burst: the body of every hit and whoosh. */
function burst(audio, { duration, frequency, gain, type = 'bandpass', slideTo = null }) {
  const ctx = ensureCtx(audio);
  if (!ctx || !audio.enabled) return;
  const t = ctx.currentTime;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx, duration);
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(frequency, t);
  if (slideTo !== null) filter.frequency.exponentialRampToValueAtTime(slideTo, t + duration);
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.001, t + duration);
  source.connect(filter).connect(amp).connect(ctx.destination);
  source.start(t);
  source.stop(t + duration);
}

/** A low sine thump under a hit, for weight. */
function thump(audio, { frequency, duration, gain }) {
  const ctx = ensureCtx(audio);
  if (!ctx || !audio.enabled) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(frequency, t);
  osc.frequency.exponentialRampToValueAtTime(40, t + duration);
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.001, t + duration);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration);
}

/** A two-tone bell for round starts and the KO. */
function bell(audio, { frequency, duration, gain }) {
  const ctx = ensureCtx(audio);
  if (!ctx || !audio.enabled) return;
  const t = ctx.currentTime;
  for (const [freq, vol] of [[frequency, gain], [frequency * 2.76, gain * 0.4]]) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(vol, t);
    amp.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration);
  }
}

export const sfx = {
  swing(audio) {
    burst(audio, { duration: 0.09, frequency: 1800, gain: 0.12, slideTo: 500 });
  },
  jabHit(audio) {
    burst(audio, { duration: 0.08, frequency: 900, gain: 0.3 });
    thump(audio, { frequency: 160, duration: 0.1, gain: 0.35 });
  },
  heavyHit(audio) {
    burst(audio, { duration: 0.16, frequency: 600, gain: 0.45 });
    thump(audio, { frequency: 110, duration: 0.2, gain: 0.55 });
  },
  specialHit(audio) {
    burst(audio, { duration: 0.24, frequency: 1200, gain: 0.4, slideTo: 200 });
    thump(audio, { frequency: 90, duration: 0.3, gain: 0.6 });
  },
  block(audio) {
    burst(audio, { duration: 0.06, frequency: 3200, gain: 0.18, type: 'highpass' });
  },
  jump(audio) {
    burst(audio, { duration: 0.12, frequency: 700, gain: 0.08, slideTo: 1600 });
  },
  roundBell(audio) {
    bell(audio, { frequency: 880, duration: 0.9, gain: 0.25 });
  },
  ko(audio) {
    thump(audio, { frequency: 70, duration: 0.7, gain: 0.7 });
    burst(audio, { duration: 0.5, frequency: 300, gain: 0.4, slideTo: 80 });
  },
};
