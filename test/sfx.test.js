import test from 'node:test';
import assert from 'node:assert/strict';
import { renderSfx, samplerEvents, SOUND_TYPES } from '../src/sfx.js';

const SR = 8000;
const render = (events, duration = 3) => renderSfx(events, { duration, sampleRate: SR });
const peak = (a, from, to) => a.slice(from, to).reduce((m, v) => Math.max(m, Math.abs(v)), 0);

test('the buffer lasts exactly the requested duration', () => {
  assert.equal(render([], 2.5).length, 2.5 * SR);
});

test('there is silence before an event and sound right after it', () => {
  const out = render([{ time: 1, type: 'key' }]);
  assert.equal(peak(out, 0, SR), 0);
  assert.ok(peak(out, SR, SR + 400) > 0.02);
});

test('the countdown sounds exist', () => {
  assert.ok(SOUND_TYPES.includes('beep') && SOUND_TYPES.includes('go'));
});

test('every sound type makes noise', () => {
  for (const type of SOUND_TYPES) {
    const out = render([{ time: 0.1, type }]);
    assert.ok(peak(out, 0, out.length) > 0.02, `${type} is silent`);
  }
});

test('the output is deterministic', () => {
  const events = [{ time: 0.2, type: 'key' }, { time: 0.4, type: 'whoosh' }];
  assert.deepEqual(render(events), render(events));
});

test('two keystrokes do not sound identical', () => {
  const out = render([{ time: 0.2, type: 'key' }, { time: 1.2, type: 'key' }]);
  const a = out.slice(Math.round(0.2 * SR), Math.round(0.2 * SR) + 200);
  const b = out.slice(Math.round(1.2 * SR), Math.round(1.2 * SR) + 200);
  assert.notDeepEqual(a, b);
});

test('an error lasts longer than a keystroke, and a gain lowers the volume', () => {
  const long = (type) => { const o = render([{ time: 0, type }]); let last = 0; o.forEach((v, i) => { if (Math.abs(v) > 0.01) last = i; }); return last; };
  assert.ok(long('error') > long('key') * 3);
  assert.ok(peak(render([{ time: 0, type: 'ding', gain: 0.5 }]), 0, 3 * SR) < peak(render([{ time: 0, type: 'ding' }]), 0, 3 * SR));
});

test('summing many events never goes beyond full scale', () => {
  const events = Array.from({ length: 200 }, (_, i) => ({ time: 0.5 + i * 0.002, type: 'thump' }));
  assert.ok(peak(render(events), 0, 3 * SR) <= 1);
});

test('events after the end of the buffer are ignored', () => {
  assert.doesNotThrow(() => render([{ time: 10, type: 'key' }], 1));
});

test('the sampler plays every sound type, spaced out so each one can be heard', () => {
  const events = samplerEvents();
  for (const type of SOUND_TYPES) assert.ok(events.some((e) => e.type === type), `${type} is missing`);
  const times = events.map((e) => e.time);
  assert.deepEqual(times, [...times].sort((a, b) => a - b));
  assert.ok(events.filter((e) => e.type !== 'key').every((e, i, list) => i === 0 || e.time - list[i - 1].time >= 0.8));
});
