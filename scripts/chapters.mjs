// Prints the YouTube chapter list of an episode, ready to paste in the description.
//   node scripts/chapters.mjs 1-boucle-for
import { readFileSync } from 'node:fs';
import { chapterMarkers } from '../src/episode.js';

const id = process.argv[2];
if (!id) {
  console.error('Usage: node scripts/chapters.mjs <episode-id>');
  process.exit(1);
}
console.log(chapterMarkers(JSON.parse(readFileSync(`episodes/${id}.json`, 'utf8'))));
