// Lanternfall sound: every note synthesized with WebAudio, no audio files.
let ctx = null;
let muted = false;
let musicTimer = null;
let step = 0;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur = 0.16, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted || !ensureCtx()) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noiseBurst(dur = 0.18, gain = 0.1, delay = 0) {
  if (muted || !ensureCtx()) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  click:  () => tone(660, 0.07, 'triangle', 0.06),
  draw:   () => tone(520, 0.12, 'sine', 0.05, 780),
  play:   () => { tone(392, 0.14, 'triangle', 0.1); tone(587, 0.18, 'triangle', 0.09, null, 0.07); },
  spell:  () => { tone(880, 0.3, 'sine', 0.08, 1560); tone(1320, 0.24, 'sine', 0.05, 1980, 0.08); },
  attack: () => { noiseBurst(0.16, 0.14); tone(180, 0.18, 'sawtooth', 0.07, 70); },
  hurt:   () => tone(220, 0.2, 'square', 0.06, 110),
  shield: () => tone(1046, 0.22, 'sine', 0.08, 1568),
  heal:   () => { tone(523, 0.2, 'sine', 0.07); tone(659, 0.22, 'sine', 0.07, null, 0.1); tone(784, 0.3, 'sine', 0.07, null, 0.2); },
  death:  () => { tone(330, 0.4, 'triangle', 0.1, 82); noiseBurst(0.3, 0.08, 0.05); },
  coin:   () => { tone(988, 0.1, 'square', 0.045); tone(1319, 0.22, 'square', 0.045, null, 0.08); },
  error:  () => tone(160, 0.16, 'square', 0.06, 120),
  turn:   () => tone(440, 0.12, 'triangle', 0.07, 554),
  win:    () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.42, 'triangle', 0.1, null, i * 0.14)),
  lose:   () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, 'triangle', 0.09, null, i * 0.2)),
};

// A slow harbour waltz in D minor, plucked sine + soft bell, loops while playing.
const MELODY = [293.7, 0, 349.2, 440, 0, 349.2, 293.7, 0, 261.6, 293.7, 0, 0,
                220, 0, 261.6, 293.7, 0, 349.2, 440, 0, 523.3, 440, 349.2, 0];
const BASS = [146.8, 0, 0, 174.6, 0, 0, 130.8, 0, 0, 146.8, 0, 0];

export function startMusic() {
  if (musicTimer || muted) return;
  ensureCtx();
  musicTimer = setInterval(() => {
    if (muted) return;
    const note = MELODY[step % MELODY.length];
    const bass = BASS[step % BASS.length];
    if (note) tone(note, 0.5, 'sine', 0.035);
    if (bass) tone(bass, 0.8, 'triangle', 0.04);
    step++;
  }, 420);
}

export function setMuted(value) {
  muted = value;
  if (muted && musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  if (!muted) startMusic();
  return muted;
}
export function isMuted() { return muted; }
export function unlockAudio() { ensureCtx(); startMusic(); }
