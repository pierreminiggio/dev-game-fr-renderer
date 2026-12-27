// Which files of a render go into the artifact the content manager downloads.
// The artifact must be FLAT (files at its root): the downloader package used by the content manager renames each extracted file into
// `artifact-<id>-<name>` and loses the files that sit in sub-folders. So the files are first copied into out/publish/.
export function publishFiles({ episode, exists }) {
  if (episode !== '' && !/^[a-z0-9-]+$/.test(episode)) throw new Error(`Invalid episode id "${episode}"`);
  if (!exists('out/video.mp4')) throw new Error('out/video.mp4 does not exist: the render did not produce a video.');

  const files = [{ from: 'out/video.mp4', to: 'out/publish/video.mp4' }];
  const description = `out/voice/${episode}/description.txt`;
  if (episode !== '' && exists(description)) files.push({ from: description, to: 'out/publish/description.txt' });
  return files;
}
