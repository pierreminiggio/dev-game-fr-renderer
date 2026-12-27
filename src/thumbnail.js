// What a thumbnail shows, from the `thumbnail` entry of an episode.
const POSES = {
  wave: { turn: -0.25, armLZ: -0.15, armRZ: 2.4, mouthOpen: 0.35 },
  cheer: { turn: -0.15, armLZ: -2.5, armRZ: 2.5, mouthOpen: 1 },
};
const FIELDS = ['number', 'label', 'keyword', 'output', 'tagline', 'pose'];

export function thumbnailSpec(episode) {
  const t = episode.thumbnail;
  if (!t || FIELDS.some((f) => !t[f])) throw new Error(`The thumbnail entry needs: ${FIELDS.join(', ')}`);
  if (!POSES[t.pose]) throw new Error(`Unknown thumbnail pose "${t.pose}" (use ${Object.keys(POSES).join(' or ')})`);
  // A monospace character is 0.6 em wide: the keyword gets 630 px at most, the rest belongs to the character.
  const keywordSize = Math.min(300, Math.floor(630 / (0.6 * t.keyword.length)));
  return { ...t, keywordSize, pose: POSES[t.pose], screen: t.screen ?? null };
}
