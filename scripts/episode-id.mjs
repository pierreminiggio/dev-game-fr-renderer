// Prints the clean episode id (empty stays empty). Fails, listing the episodes, when there is no such episode.
//   node scripts/episode-id.mjs "<what was typed>"
import { readdirSync } from 'node:fs';
import { episodeId } from '../src/episode-id.js';

const typed = process.argv[2] ?? '';
try {
  if (typed.trim() === '') console.log('');
  else {
    const id = episodeId(typed);
    const known = readdirSync('episodes').filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5))
      .sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
    if (!known.includes(id)) throw new Error(`No episode ${JSON.stringify(typed)}. Episodes: ${known.join(', ')}`);
    console.log(id);
  }
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
