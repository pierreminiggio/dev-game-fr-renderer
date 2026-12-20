// Pure helpers used by scripts/render.mjs (frame planning, sizes, ffmpeg arguments, CLI parsing).
export const frameCount = (duration, fps) => Math.round(duration * fps);

export const frameTimes = (duration, fps) =>
  Array.from({ length: frameCount(duration, fps) }, (_, i) => i / fps);

const BASE = { 916: [1080, 1920], 169: [1920, 1080] };
const even = (n) => Math.round(n / 2) * 2;

export function dimensionsFor(format, scale = 1) {
  const base = BASE[format];
  if (!base) throw new Error(`Unknown format "${format}" (use 916 or 169)`);
  return { width: even(base[0] * scale), height: even(base[1] * scale) };
}

export const ffmpegArgs = ({ fps, framesDir, output }) => [
  '-y', '-framerate', String(fps), '-i', `${framesDir}/frame_%05d.png`,
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-movflags', '+faststart', output,
];

const parseSwitch = (value) => {
  if (value === 'on') return true;
  if (value === 'off') return false;
  throw new Error('Invalid audio value (use on or off)');
};

export function parseArgs(argv) {
  const o = { format: null, fps: 30, scale: 1, times: null, out: 'out', episode: null, voiceDir: null, audio: true };
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i];
    const value = argv[i + 1];
    if (key === '--format') o.format = value;
    else if (key === '--fps') o.fps = Number(value);
    else if (key === '--scale') o.scale = Number(value);
    else if (key === '--times') o.times = value.split(',').map(Number);
    else if (key === '--out') o.out = value;
    else if (key === '--episode') o.episode = value;
    else if (key === '--voice-dir') o.voiceDir = value;
    else if (key === '--audio') o.audio = parseSwitch(value);
    else throw new Error(`Unknown option ${key}`);
  }
  if (!Number.isFinite(o.fps) || o.fps <= 0) throw new Error('Invalid fps');
  if (!Number.isFinite(o.scale) || o.scale <= 0) throw new Error('Invalid scale');
  if (o.times && o.times.some((t) => !Number.isFinite(t))) throw new Error('Invalid times');
  if (o.episode !== null && !/^[a-z0-9-]+$/.test(o.episode)) throw new Error('Invalid episode id (lowercase letters, digits and dashes)');
  return o;
}

/** Turns the result of spawnSync('ffmpeg', ...) into an error message, or null when the encode succeeded. */
export function ffmpegFailure(result) {
  if (result.error?.code === 'ENOENT') return 'ffmpeg is not installed or not found in PATH';
  if (result.error) return `Could not run ffmpeg: ${result.error.message}`;
  if (result.signal) return `ffmpeg was stopped by signal ${result.signal}`;
  if (result.status !== 0) return `ffmpeg exited with code ${result.status}`;
  return null;
}

/** An explicit --format wins, then the episode's own format, then vertical. */
export const resolveFormat = (opts, episode) => opts.format ?? episode?.format ?? '916';
