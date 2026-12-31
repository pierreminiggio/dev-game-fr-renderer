// Prints the clean episode id (empty stays empty). Fails, listing the episodes, when there is no such episode.
//   node scripts/episode-id.mjs "<what was typed>"
import { readdirSync } from 'node:fs';
import { episodeId } from '../src/episode-id.js';
import { parseEpisodeId } from '../src/shorts.js';

const typed = process.argv[2] ?? '';
try {
  if (typed.trim() === '') console.log('');
  else {
    const id = episodeId(typed);
    const { base, short } = parseEpisodeId(id);
    const list = (dir) => readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5))
      .sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
    if (!list(short ? 'episodes-shorts' : 'episodes').includes(base)) {
      throw new Error(`No episode ${JSON.stringify(typed)}. Episodes (add "shorts-" in front for the Short): ${list('episodes').join(', ')}`);
    }
    console.log(id);
  }
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
