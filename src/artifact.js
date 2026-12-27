// Which files of a render go into the artifact the content manager downloads.
// The artifact must be FLAT (files at its root): the downloader package used by the content manager renames each extracted file into
// `artifact-<id>-<name>` and loses the files that sit in sub-folders. So the files are first copied into out/publish/.
/** @param only 'thumbnail' or 'metadata' to publish just that part; everything otherwise */
export function publishFiles({ episode, exists, only = '' }) {
  if (episode !== '' && !/^[a-z0-9-]+$/.test(episode)) throw new Error(`Invalid episode id "${episode}"`);
  if (!['', 'thumbnail', 'metadata'].includes(only)) throw new Error(`Unknown artifact part "${only}"`);
  const video = { part: 'video', from: 'out/video.mp4' };
  const episodeFiles = episode === '' ? [] : [
    { part: 'thumbnail', from: 'out/thumbnail.jpg' },
    ...['title.txt', 'description.txt', 'subtitles.srt'].map((name) => ({ part: 'metadata', from: `out/voice/${episode}/${name}` })),
  ];

  return [video, ...episodeFiles]
    .filter(({ part, from }) => {
      if (only && part !== only) return false;
      if (exists(from)) return true;
      if (only || part === 'video') throw new Error(`${from} does not exist: it was not produced.`);
      return false;
    })
    .map(({ from }) => ({ from, to: `out/publish/${from.split('/').at(-1)}` }));
}
