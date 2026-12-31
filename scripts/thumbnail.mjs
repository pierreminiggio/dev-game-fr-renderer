// Renders the 1280x720 YouTube thumbnail of an episode.
// A short (shorts-<id>) gets a vertical 1080x1920 one.
//   node scripts/thumbnail.mjs --episode 1-boucle-for [--out out/thumbnail.jpg]
import http from 'node:http';
import path from 'node:path';
import { readFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';
import { resolveStaticPath, contentType } from '../src/static-path.js';
import { parseEpisodeId } from '../src/shorts.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { values } = parseArgs({ options: { episode: { type: 'string' }, out: { type: 'string', default: 'out/thumbnail.jpg' } } });
if (!values.episode || !/^[a-z0-9-]+$/.test(values.episode)) throw new Error('Usage: node scripts/thumbnail.mjs --episode <id>');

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

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
try {
  const viewport = parseEpisodeId(values.episode).short ? { width: 1080, height: 1920 } : { width: 1280, height: 720 };
  const page = await browser.newPage({ viewport });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/public/thumbnail.html?episode=${values.episode}`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 60_000 }).catch((e) => {
    throw new Error(errors.join('\n') || e.message);
  });
  await mkdir(path.dirname(values.out), { recursive: true });
  await page.screenshot({ path: values.out, type: 'jpeg', quality: 90 });
  console.log(`Wrote ${values.out}`);
} finally {
  await browser.close();
  server.close();
}
