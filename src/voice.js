// Voice synthesis helpers (Piper): what to say, how to call Piper, a report, and the credits a voice requires.
import { introDelay } from './timeline.js';

/** The texts to synthesise: the hook line, then one narration per chapter (the `spoken` text if there is one). */
export const voiceJobs = (episode) => [
  { name: 'hook', text: episode.hook },
  ...episode.chapters.map((c) => ({ name: c.id, text: c.spoken ?? c.narration })),
];

const DEFAULT_VOICES = { azure: 'fr-FR-RemyMultilingualNeural', piper: 'fr_FR-siwis-medium' };

/** Azure multilingual voices can say English words inside French sentences; Piper's French voices cannot. */
export function resolveVoice({ provider = 'azure', voice }) {
  if (!DEFAULT_VOICES[provider]) throw new Error(`Unknown provider "${provider}" (use azure or piper)`);
  return { provider, voice: voice || DEFAULT_VOICES[provider] };
}

/** Arguments after `python3 -m piper`; the text is sent on stdin. */
export const piperArgs = ({ voice, dataDir, output }) => ['-m', voice, '--data-dir', dataDir, '-f', output, '--sentence-silence', '0.35'];

const seconds = (n) => n.toFixed(1);
const lengths = (episode) => episode.chapters.map((c, i) => (episode.chapters[i + 1]?.start ?? episode.durationSeconds) - c.start);

export function voiceReport(episode, retimed, durations) {
  const before = lengths(episode);
  const after = lengths(retimed);
  const rows = episode.chapters.map((c, i) =>
    `| ${c.title} | ${seconds(durations.chapters[c.id] ?? 0)} | ${seconds(before[i])} | ${seconds(after[i])} |`);
  return [
    `Hook line: ${seconds(durations.hook)} s (the selfie lasts ${seconds(introDelay(durations.hook))} s longer than the base intro)`,
    '',
    '| Chapter | Narration (s) | Length before (s) | Length after (s) |',
    '| --- | ---: | ---: | ---: |',
    ...rows,
    '',
    `Total: ${seconds(episode.durationSeconds)} s before, ${seconds(retimed.durationSeconds)} s after.`,
  ].join('\n');
}

/** Attribution owed for a voice. It is not part of the description; null when nothing is required. */
export const voiceCredits = ({ provider, voice }) => {
  if (provider !== 'piper') return null;
  if (voice === 'fr_FR-siwis-medium') return 'Piper fr_FR-siwis-medium, SIWIS dataset (CC BY 4.0, https://creativecommons.org/licenses/by/4.0/)';
  return `Piper ${voice}: check the licence of this voice before publishing.`;
};
