// Blendsmith's sounds: tiny synthesized bleeps through WebAudio, no files.
// The context is created on the first user gesture (browsers require that);
// until then every call is a silent no-op.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function audio() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** One note: an oscillator blip at `freq` Hz for `seconds`, fading out. */
function blip(freq, seconds, type = 'sine', volume = 0.12, when = 0) {
  const ac = audio();
  if (!ac) return;
  const start = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

export const sfx = {
  /** A tile clicks into a slot. */
  tile() { blip(660, 0.06, 'triangle', 0.08); },
  /** A tile is taken back out. */
  untile() { blip(440, 0.06, 'triangle', 0.06); },
  /** A wrong forge: low buzz. */
  wrong() { blip(160, 0.22, 'sawtooth', 0.07); blip(110, 0.28, 'sawtooth', 0.06, 0.05); },
  /** A word forged: rising chime. */
  forged() { blip(523, 0.1, 'sine', 0.12); blip(659, 0.1, 'sine', 0.12, 0.09); blip(784, 0.18, 'sine', 0.12, 0.18); },
  /** A round lost: descending sigh. */
  burned() { blip(392, 0.16, 'triangle', 0.1); blip(262, 0.3, 'triangle', 0.1, 0.14); },
  /** The game ends: a little fanfare. */
  fanfare() {
    [523, 659, 784, 1047].forEach((f, i) => blip(f, 0.16, 'sine', 0.11, i * 0.11));
    blip(1319, 0.35, 'sine', 0.1, 0.46);
  },
  /** A hint is spent. */
  hint() { blip(880, 0.08, 'sine', 0.08); blip(1175, 0.12, 'sine', 0.07, 0.07); },
};
