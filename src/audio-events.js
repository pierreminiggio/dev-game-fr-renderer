// Which sound plays when: derived from the episode timeline, so sound and picture can never drift apart.
import { TYPING_CPS, LINE_DELAY } from './episode-timeline.js';

export const TYPING_GAIN = 0.3; // about -10 dB: the keys must stay well under the voice

export function audioEvents(timeline) {
  const delay = timeline.intro.delay;
  const events = [
    { time: 2.3 + delay, type: 'whoosh', gain: 0.8 }, // take-off
    { time: 3.5 + delay, type: 'thump' }, // landing on the stool
    { time: 4.2 + delay, type: 'whoosh', gain: 0.5 }, // the camera moves into the screen
  ];
  for (const step of timeline.steps) {
    if (step.countdown) {
      for (let k = 0; k < step.countdown; k++) events.push({ time: step.countdownStart + k, type: 'beep' });
      events.push({ time: step.countdownEnd, type: 'go' });
    }
    for (const { kind, char, at } of step.strokes) {
      if (kind === 'move') continue;
      const type = kind === 'delete' ? 'key' : char === '\n' ? 'enter' : char === ' ' ? 'space' : 'key';
      events.push({ time: step.typeStart + at, type, gain: TYPING_GAIN });
    }
    events.push({ time: step.runAt, type: 'enter' });
    if (step.stopAt !== null) {
      for (let t = step.runAt; t < step.stopAt; t += LINE_DELAY) events.push({ time: t, type: 'tick' });
      events.push({ time: step.stopAt, type: 'error' });
    } else {
      for (const { text, start, end } of step.answers) {
        [...text].forEach((_, i) => events.push({ time: start + i / TYPING_CPS, type: 'key', gain: TYPING_GAIN }));
        events.push({ time: end, type: 'enter' });
      }
      // A dialogue already makes its own sounds: only plain output lines tick.
      if (step.isError) events.push({ time: step.lineTimes.at(-1), type: 'error' });
      else {
        const answered = new Set(step.answers.map((a) => a.line));
        step.lineTimes.forEach((time, i) => { if (!answered.has(i)) events.push({ time, type: 'tick' }); });
        events.push({ time: step.outputEnd, type: 'ding', gain: 0.6 });
      }
    }
  }
  for (const chapter of timeline.chapters.slice(1)) events.push({ time: chapter.start, type: 'chapter', gain: 0.7 });
  return events.sort((a, b) => a.time - b.time);
}
