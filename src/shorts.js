// A short is the vertical version of a long episode: episodes-shorts/<id>.json only holds what differs from episodes/<id>.json.
export const SHORTS_PREFIX = 'shorts-';
export const SHORTS_MAX_SECONDS = 180; // YouTube: a longer vertical video is not a Short

export const parseEpisodeId = (id) => (id.startsWith(SHORTS_PREFIX)
  ? { base: id.slice(SHORTS_PREFIX.length), short: true }
  : { base: id, short: false });

/** Each entry of the short file replaces the long one. `ready` is never inherited: a short is reviewed on its own. */
export const shortsEpisode = (long, own) => ({
  ...long, ...own, id: `${SHORTS_PREFIX}${long.id}`, format: '916', short: true, ready: own.ready ?? false,
});

/** @param readJson reads a file of the repository, from its path: 'episodes/<id>.json' */
export async function loadEpisode(id, readJson) {
  const { base, short } = parseEpisodeId(id);
  const long = await readJson(`episodes/${base}.json`);
  return short ? shortsEpisode(long, await readJson(`episodes-shorts/${base}.json`)) : long;
}
