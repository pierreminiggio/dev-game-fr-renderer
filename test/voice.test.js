import test from 'node:test';
import assert from 'node:assert/strict';
import { voiceJobs, piperArgs, voiceReport, voiceCredits, resolveVoice } from '../src/voice.js';
import { retimeEpisode } from '../src/retime.js';

const episode = () => ({
  id: 'demo', title: 'Demo', format: '169', durationSeconds: 120, hook: 'Salut !',
  chapters: [
    { id: 'a', title: 'Alpha', start: 0, narration: 'Texte A.' },
    { id: 'b', title: 'Beta', start: 40, narration: 'range(3)', spoken: 'range de trois' },
    { id: 'c', title: 'Gamma', start: 100, narration: 'Texte C.' },
  ],
});

test('voiceJobs lists the hook then each chapter, using the spoken text when there is one', () => {
  assert.deepEqual(voiceJobs(episode()), [
    { name: 'hook', text: 'Salut !' }, { name: 'a', text: 'Texte A.' },
    { name: 'b', text: 'range de trois' }, { name: 'c', text: 'Texte C.' },
  ]);
});

test('piperArgs selects the voice, the voice folder and the output file', () => {
  const args = piperArgs({ voice: 'fr_FR-siwis-medium', dataDir: 'voices', output: 'out/a.wav' });
  assert.deepEqual(args.slice(0, 4), ['-m', 'fr_FR-siwis-medium', '--data-dir', 'voices']);
  assert.ok(args.join(' ').includes('-f out/a.wav'));
});

test('voiceReport is a markdown table with the narration length of each chapter and the new timing', () => {
  const ep = episode();
  const durations = { hook: 3, chapters: { a: 6, b: 25, c: 4 } };
  const report = voiceReport(ep, retimeEpisode(ep, durations), durations);
  assert.match(report, /\| Chapter \| Narration \(s\) \|/);
  assert.match(report, /\| Beta \| 25\.0 \|/);
  assert.match(report, /hook.*3\.0/i);
});

test('resolveVoice picks a default voice for each provider', () => {
  assert.deepEqual(resolveVoice({ provider: 'azure' }), { provider: 'azure', voice: 'fr-FR-RemyMultilingualNeural' });
  assert.deepEqual(resolveVoice({ provider: 'piper' }), { provider: 'piper', voice: 'fr_FR-siwis-medium' });
  assert.deepEqual(resolveVoice({ provider: 'azure', voice: 'fr-FR-VivienneMultilingualNeural' }).voice, 'fr-FR-VivienneMultilingualNeural');
  assert.throws(() => resolveVoice({ provider: 'robot' }), /provider/i);
});


test('a Piper voice has an attribution to keep, an Azure voice has none', () => {
  assert.match(voiceCredits({ provider: 'piper', voice: 'fr_FR-siwis-medium' }), /CC BY 4\.0/);
  assert.match(voiceCredits({ provider: 'piper', voice: 'fr_FR-upmc-medium' }), /licence/);
  assert.equal(voiceCredits({ provider: 'azure', voice: 'x' }), null);
});
