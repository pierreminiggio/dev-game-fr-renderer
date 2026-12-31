// Synthesises the narration, measures it, and writes what the render needs.
//   node scripts/voice.mjs --episode 1-boucle-for [--provider azure|piper] [--voice <name>] [--out out/voice/<id>]
// azure (default): needs AZURE_SPEECH_KEY and AZURE_SPEECH_REGION. Programming terms are spoken in English.
// piper: offline and free, but a French-only voice: it cannot say English terms (pip install -r requirements-voice.txt first).
import { parseArgs } from 'node:util';
import { spawnSync } from 'node:child_process';
import { readFileSync, mkdirSync, writeFileSync, appendFileSync } from 'node:fs';
import path from 'node:path';
import { voiceJobs, piperArgs, resolveVoice, voiceReport, voiceCredits } from '../src/voice.js';
import { toSsml, episodeTerms } from '../src/speech.js';
import { plainNarration } from '../src/narration.js';
import { synthesizeAzure } from '../src/azure-tts.js';
import { descriptionText, titleText } from '../src/metadata.js';
import { subtitlesSrt } from '../src/subtitles.js';
import { retimeEpisode } from '../src/retime.js';
import { wavInfo } from '../src/wav.js';
import { loadEpisode } from '../src/shorts.js';

const { values } = parseArgs({
  options: {
    episode: { type: 'string' }, provider: { type: 'string', default: 'azure' }, voice: { type: 'string' },
    'data-dir': { type: 'string', default: 'voices' }, out: { type: 'string' }, cta: { type: 'string', default: '' },
  },
});
if (!values.episode || !/^[a-z0-9-]+$/.test(values.episode)) throw new Error('Usage: node scripts/voice.mjs --episode <id>');
const { provider, voice } = resolveVoice({ provider: values.provider, voice: values.voice });
const outDir = values.out ?? path.join('out', 'voice', values.episode);
const episode = await loadEpisode(values.episode, async (file) => JSON.parse(readFileSync(file, 'utf8')));
mkdirSync(outDir, { recursive: true });

const { AZURE_SPEECH_KEY: key, AZURE_SPEECH_REGION: region } = process.env;
if (provider === 'azure' && (!key || !region)) {
  throw new Error('Set AZURE_SPEECH_KEY and AZURE_SPEECH_REGION (GitHub: Settings > Secrets and variables > Actions), or use --provider piper.');
}
if (provider === 'piper') console.warn('Warning: Piper cannot pronounce English programming terms; use the azure provider for that.');

async function synthesize(job, output) {
  if (provider === 'azure') {
    const ssml = toSsml(job.text, { voice, terms: episodeTerms(episode) });
    writeFileSync(output, await synthesizeAzure({ region, key, ssml }));
    return;
  }
  const python = process.env.PYTHON ?? 'python3';
  const run = spawnSync(python, ['-m', 'piper', ...piperArgs({ voice, dataDir: values['data-dir'], output })], { input: plainNarration(job.text), encoding: 'utf8' });
  if (run.error || run.status !== 0) throw new Error(`Piper failed on "${job.name}": ${run.error?.message ?? run.stderr}`);
}

const durations = { hook: 0, chapters: {} };
for (const job of voiceJobs(episode)) {
  const output = path.join(outDir, `${job.name}.wav`);
  await synthesize(job, output);
  const seconds = wavInfo(readFileSync(output)).durationSeconds;
  if (job.name === 'hook') durations.hook = seconds;
  else durations.chapters[job.name] = seconds;
  console.log(`✔ ${job.name}: ${seconds.toFixed(1)} s`);
}

const retimed = retimeEpisode(episode, durations);
const report = voiceReport(episode, retimed, durations);
const description = descriptionText(retimed, { cta: values.cta });
writeFileSync(path.join(outDir, 'title.txt'), `${titleText(retimed)}\n`);
writeFileSync(path.join(outDir, 'subtitles.srt'), subtitlesSrt(retimed, durations));
const credits = voiceCredits({ provider, voice });
if (credits) console.warn(`Attribution required by the voice (not added to the description): ${credits}`);
writeFileSync(path.join(outDir, 'durations.json'), `${JSON.stringify(durations, null, 2)}\n`);
writeFileSync(path.join(outDir, 'report.md'), `${report}\n`);
writeFileSync(path.join(outDir, 'description.txt'), `${description}\n`);
console.log(`\n${report}`);
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Voice (${provider}: ${voice})\n\n${report}\n\n### YouTube description\n\n\`\`\`\n${description}\n\`\`\`\n`);
}
