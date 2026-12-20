import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTimeline } from '../src/episode-timeline.js';
import { narrationPlacements, mixArgs } from '../src/mix.js';

const episode = () => ({
  id: 'demo', title: 'Demo', format: '169', durationSeconds: 120, hook: 'Hook.',
  chapters: [
    { id: 'a', title: 'Alpha', start: 0, narration: 'A.' },
    { id: 'b', title: 'Beta', start: 40, narration: 'B.' },
    { id: 'c', title: 'Gamma', start: 100, narration: 'C.' },
  ],
});

test('the hook is spoken from 0.3 s, each chapter 0.4 s after it starts (the first after the intro)', () => {
  assert.deepEqual(narrationPlacements(buildTimeline(episode())), [
    { name: 'hook', at: 0.3 }, { name: 'a', at: 7.9 }, { name: 'b', at: 40.4 }, { name: 'c', at: 100.4 },
  ]);
});

test('a longer hook pushes the first chapter narration back', () => {
  const ep = { ...episode(), hookSeconds: 4 };
  assert.equal(narrationPlacements(buildTimeline(ep))[1].at, 9.8);
});

test('mixArgs delays each voice, lowers the sound effects and keeps the video as is', () => {
  const args = mixArgs({
    video: 'v.mp4', sfx: 'sfx.wav', output: 'out.mp4',
    voices: [{ file: 'hook.wav', at: 0.3 }, { file: 'a.wav', at: 7.9 }],
  });
  const text = args.join(' ');
  assert.deepEqual(args.slice(args.indexOf('-i'), args.indexOf('-i') + 2), ['-i', 'v.mp4']);
  assert.ok(text.includes('-i sfx.wav') && text.includes('-i hook.wav') && text.includes('-i a.wav'));
  const filter = args[args.indexOf('-filter_complex') + 1];
  assert.match(filter, /adelay=300\|300/);
  assert.match(filter, /adelay=7900\|7900/);
  assert.match(filter, /volume=0\.5/);
  assert.match(filter, /amix=inputs=3/);
  assert.match(filter, /loudnorm=I=-16:TP=-1\.5/); // YouTube plays around -14 LUFS: normalise the final mix
  assert.match(filter, /aresample=44100\[a\]$/); // loudnorm upsamples to 192 kHz, bring it back
  assert.ok(text.includes('-c:v copy'));
  assert.equal(args.at(-1), 'out.mp4');
});

test('mixArgs works with sound effects only', () => {
  const args = mixArgs({ video: 'v.mp4', sfx: 'sfx.wav', output: 'o.mp4', voices: [] });
  assert.match(args[args.indexOf('-filter_complex') + 1], /amix=inputs=1/);
});
