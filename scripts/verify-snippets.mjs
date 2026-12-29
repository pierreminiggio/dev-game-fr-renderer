// Runs every code snippet of every episode with Python and checks the output promised in the episode file.
//   node scripts/verify-snippets.mjs [episodes-dir]     (PYTHON=python3.12 to pick another interpreter)
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { validateEpisode, collectSnippets, compareOutput, pythonRun } from '../src/episode.js';
import { buildTimeline, scheduleErrors } from '../src/episode-timeline.js';

const dir = path.resolve(process.argv[2] ?? 'episodes');
const python = process.env.PYTHON ?? 'python3';
const env = { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' };

const version = spawnSync(python, ['--version'], { encoding: 'utf8' });
console.log(version.error ? `Python not found (${python})` : `Using ${(version.stdout || version.stderr).trim()}`);

let problems = 0;
for (const file of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
  const episode = JSON.parse(readFileSync(path.join(dir, file), 'utf8'));
  const invalid = [...validateEpisode(episode)];
  if (!invalid.length) invalid.push(...scheduleErrors(buildTimeline(episode)));
  if (invalid.length) {
    problems += invalid.length;
    invalid.forEach((e) => console.error(`✘ ${episode.id ?? file}: ${e}`));
    continue;
  }
  for (const snippet of collectSnippets(episode)) {
    const endless = snippet.expect.infinite !== undefined;
    const { args, input } = pythonRun(snippet);
    // A folder of its own: snippets that write files leave nothing behind and share nothing.
    const cwd = mkdtempSync(path.join(tmpdir(), 'snippet-'));
    const result = spawnSync(python, args, {
      cwd, input, encoding: 'utf8', timeout: endless ? 1_000 : 10_000, maxBuffer: 1024 * 1024, env,
    });
    rmSync(cwd, { recursive: true, force: true });
    const problem = compareOutput(snippet, result);
    if (problem) {
      problems += 1;
      console.error(`✘ ${episode.id} / ${snippet.chapterId}: ${problem}`);
    } else {
      console.log(`✔ ${episode.id} / ${snippet.chapterId} / ${snippet.id}`);
    }
  }
}
if (problems) {
  console.error(`\n${problems} problem(s) found.`);
  process.exit(1);
}
console.log('\nAll snippets behave as the episode says.');
