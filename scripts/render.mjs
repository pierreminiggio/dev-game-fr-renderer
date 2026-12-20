// Renders the video: serves the repo locally, drives headless Chromium frame by frame, encodes with ffmpeg.
//   node scripts/render.mjs [--episode <id>] [--format 916|169] [--fps 30] [--scale 1] [--out out]
//   node scripts/render.mjs --times 0,3.5,7.5     (inspect mode: only those instants, as PNGs, no video)
import http from 'node:http';
import path from 'node:path';
import { readFile, mkdir, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { DURATION } from '../src/timeline.js';
import { parseArgs, frameTimes, dimensionsFor, ffmpegArgs, ffmpegFailure, resolveFormat } from '../src/render-plan.js';
import { resolveStaticPath, contentType } from '../src/static-path.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const opts = parseArgs(process.argv.slice(2));
const episode = opts.episode
  ? JSON.parse(await readFile(path.join(root, 'episodes', `${opts.episode}.json`), 'utf8'))
  : null;
const { width, height } = dimensionsFor(resolveFormat(opts, episode), opts.scale);
const duration = episode ? episode.durationSeconds : DURATION;

const server = http.createServer(async (req, res) => {
  const file = resolveStaticPath(root, req.url);
  if (!file) return void res.writeHead(403).end();
  try {
    res.writeHead(200, { 'content-type': contentType(file) }).end(await readFile(file));
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}/${episode ? `?episode=${opts.episode}` : ''}`;

const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
let failed = false;
try {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('console', (m) => console.log('[page]', m.text()));
  page.on('pageerror', (e) => { failed = true; console.error('[page error]', e); });
  await page.goto(url);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 60_000 });

  const shoot = async (t, file) => {
    await page.evaluate((time) => window.renderAt(time), t);
    await page.screenshot({ path: file, type: 'png' });
  };

  if (opts.times) {
    const dir = path.join(opts.out, 'inspect');
    await rm(dir, { recursive: true, force: true });
    await mkdir(dir, { recursive: true });
    for (const t of opts.times) await shoot(t, path.join(dir, `t_${t.toFixed(2)}.png`));
    console.log(`Wrote ${opts.times.length} image(s) to ${dir}`);
  } else {
    const framesDir = path.join(opts.out, 'frames');
    await rm(framesDir, { recursive: true, force: true });
    await mkdir(framesDir, { recursive: true });
    const times = frameTimes(duration, opts.fps);
    for (const [i, t] of times.entries()) {
      await shoot(t, path.join(framesDir, `frame_${String(i).padStart(5, '0')}.png`));
      if (i % (opts.fps * 5) === 0) console.log(`Frame ${i + 1}/${times.length}`);
    }
    const output = path.join(opts.out, 'video.mp4');
    const ffmpeg = spawnSync('ffmpeg', ffmpegArgs({ fps: opts.fps, framesDir, output }), { stdio: 'inherit' });
    const problem = ffmpegFailure(ffmpeg);
    if (problem) throw new Error(problem);
    console.log(`Wrote ${output} (${width}x${height}, ${times.length} frames)`);
  }
} finally {
  await browser.close();
  server.close();
}
if (failed) process.exit(1);
