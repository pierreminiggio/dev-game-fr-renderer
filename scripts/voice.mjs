// Synthesises the narration with Piper, measures it, and writes what the render needs.
//   node scripts/voice.mjs --episode boucle-for [--voice fr_FR-siwis-medium] [--data-dir voices] [--out out/voice/<id>]
// Needs: pip install -r requirements-voice.txt  and  python3 -m piper.download_voices <voice> --data-dir voices
import { parseArgs } from 'node:util';
import { spawnSync } from 'node:child_process';
import { readFileSync, mkdirSync, writeFileSync, appendFileSync } from 'node:fs';
import path from 'node:path';
import { voiceJobs, piperArgs, voiceReport, descriptionText } from '../src/voice.js';
import { retimeEpisode } from '../src/retime.js';
import { wavInfo } from '../src/wav.js';

const { values } = parseArgs({
  options: { episode: { type: 'string' }, voice: { type: 'string', default: 'fr_FR-siwis-medium' }, 'data-dir': { type: 'string', default: 'voices' }, out: { type: 'string' } },
});
if (!values.episode || !/^[a-z0-9-]+$/.test(values.episode)) throw new Error('Usage: node scripts/voice.mjs --episode <id>');
const outDir = values.out ?? path.join('out', 'voice', values.episode);
const python = process.env.PYTHON ?? 'python3';
const episode = JSON.parse(readFileSync(path.join('episodes', `${values.episode}.json`), 'utf8'));
mkdirSync(outDir, { recursive: true });

const durations = { hook: 0, chapters: {} };
for (const job of voiceJobs(episode)) {
  const output = path.join(outDir, `${job.name}.wav`);
  const run = spawnSync(python, ['-m', 'piper', ...piperArgs({ voice: values.voice, dataDir: values['data-dir'], output })], { input: job.text, encoding: 'utf8' });
  if (run.error || run.status !== 0) throw new Error(`Piper failed on "${job.name}": ${run.error?.message ?? run.stderr}`);
  const seconds = wavInfo(readFileSync(output)).durationSeconds;
  if (job.name === 'hook') durations.hook = seconds;
  else durations.chapters[job.name] = seconds;
  console.log(`✔ ${job.name}: ${seconds.toFixed(1)} s`);
}

const retimed = retimeEpisode(episode, durations);
const report = voiceReport(episode, retimed, durations);
writeFileSync(path.join(outDir, 'durations.json'), `${JSON.stringify(durations, null, 2)}\n`);
writeFileSync(path.join(outDir, 'report.md'), `${report}\n`);
writeFileSync(path.join(outDir, 'description.txt'), `${descriptionText(retimed, { voice: values.voice })}\n`);
console.log(`\n${report}`);
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Voice (${values.voice})\n\n${report}\n\n### YouTube description\n\n\`\`\`\n${descriptionText(retimed, { voice: values.voice })}\n\`\`\`\n`);
}
