// Sound effects synthesised from scratch (no sound files): keys, run, output ticks, error, success, whoosh, thump.
export const SOUND_TYPES = ['key', 'space', 'enter', 'tick', 'error', 'ding', 'whoosh', 'thump', 'chapter', 'beep', 'go'];
const TAU = Math.PI * 2;

/** Small deterministic random generator (mulberry32), so the same video always has the same sound. */
function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const make = (seconds, sr, fn) => Float32Array.from({ length: Math.round(seconds * sr) }, (_, i) => fn(i / sr, i));
const noise = (rand) => rand() * 2 - 1;

const SYNTH = {
  key(sr, rand) {
    const pitch = 1000 + rand() * 500;
    let previous = 0;
    return make(0.045, sr, (t) => {
      const n = noise(rand);
      const click = (n - previous * 0.85) * Math.exp(-t * 140) * 0.5;
      previous = n;
      return click + Math.sin(TAU * pitch * t) * Math.exp(-t * 90) * 0.35;
    });
  },
  space(sr, rand) {
    let low = 0;
    return make(0.07, sr, (t) => {
      low += 0.3 * (noise(rand) - low);
      return Math.sin(TAU * 380 * t) * Math.exp(-t * 60) * 0.5 + low * Math.exp(-t * 80) * 0.6;
    });
  },
  enter(sr, rand) {
    let previous = 0;
    return make(0.12, sr, (t) => {
      const n = noise(rand);
      const click = (n - previous * 0.8) * Math.exp(-t * 120) * 0.4;
      previous = n;
      return Math.sin(TAU * 160 * t) * Math.exp(-t * 45) * 0.7 + click;
    });
  },
  tick: (sr, rand) => make(0.015, sr, (t) => noise(rand) * Math.exp(-t * 400) * 0.35),
  error: (sr) => make(0.5, sr, (t) => {
    const first = t < 0.22;
    const freq = first ? 233 : 175;
    const env = first ? Math.exp(-t * 3) : Math.exp(-(t - 0.22) * 5);
    const wave = Math.sign(Math.sin(TAU * freq * t)) * 0.3 + Math.sin(TAU * freq * 2 * t) * 0.1;
    return wave * env * 0.8;
  }),
  ding: (sr) => make(0.8, sr, (t) => {
    const note = (freq, from) => (t < from ? 0 : Math.sin(TAU * freq * (t - from)) * Math.exp(-(t - from) * 7));
    return (note(1318.5, 0) + note(1760, 0.12)) * 0.35;
  }),
  whoosh(sr, rand) {
    const length = 0.8;
    let y = 0;
    return make(length, sr, (t) => {
      const shape = Math.sin((Math.PI * t) / length);
      y += (0.03 + 0.45 * shape * shape) * (noise(rand) - y);
      return y * Math.pow(shape, 1.5) * 1.5;
    });
  },
  thump(sr, rand) {
    let phase = 0;
    return make(0.4, sr, (t) => {
      phase += (TAU * (45 + 40 * Math.exp(-t * 18))) / sr;
      return Math.sin(phase) * Math.exp(-t * 10) * 0.9 + noise(rand) * Math.exp(-t * 200) * 0.2;
    });
  },
  beep: (sr) => make(0.16, sr, (t) => Math.sin(TAU * 660 * t) * Math.min(1, t * 400) * Math.exp(-t * 16) * 0.45),
  go: (sr) => make(0.4, sr, (t) => (Math.sin(TAU * 1046.5 * t) * 0.4 + Math.sin(TAU * 1568 * t) * 0.2) * Math.min(1, t * 400) * Math.exp(-t * 6)),
  chapter: (sr) => make(0.35, sr, (t) => {
    const note = (freq, from) => (t < from ? 0 : Math.sin(TAU * freq * (t - from)) * Math.exp(-(t - from) * 14));
    return (note(660, 0) + note(990, 0.09)) * 0.3;
  }),
};

/**
 * Mixes the sound events into one mono buffer.
 * @param {{time:number, type:string, gain?:number}[]} events
 */
export function renderSfx(events, { duration, sampleRate = 44100 }) {
  const out = new Float32Array(Math.round(duration * sampleRate));
  events.forEach((event, index) => {
    const synth = SYNTH[event.type];
    if (!synth) throw new Error(`Unknown sound "${event.type}"`);
    const start = Math.round(event.time * sampleRate);
    if (start >= out.length) return;
    const sound = synth(sampleRate, random(1000 + index * 7919 + SOUND_TYPES.indexOf(event.type)));
    const gain = event.gain ?? 1;
    for (let i = 0; i < sound.length && start + i < out.length; i++) out[start + i] += sound[i] * gain;
  });
  return out.map((v) => Math.tanh(v)); // soft limiter: never beyond full scale
}

/** One of each sound, spaced out (keystrokes come as a short burst), to listen to the whole palette. */
export function samplerEvents() {
  const events = [];
  let time = 0.5;
  for (const type of SOUND_TYPES) {
    if (type === 'key') {
      for (let i = 0; i < 8; i++) events.push({ time: time + i / 14, type });
      time += 1.2;
    } else {
      events.push({ time, type });
      time += 1.2;
    }
  }
  return events;
}
