// Copies the files to publish into out/publish/, flat, before they are uploaded as the artifact.
//   node scripts/collect-artifact.mjs [--episode <id>] [--only thumbnail|metadata]
import { parseArgs } from 'node:util';
import { copyFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { publishFiles } from '../src/artifact.js';

const { values } = parseArgs({ options: { episode: { type: 'string', default: '' }, only: { type: 'string', default: '' } } });
const files = publishFiles({ episode: values.episode, exists: existsSync, only: values.only });

rmSync('out/publish', { recursive: true, force: true });
mkdirSync('out/publish', { recursive: true });
for (const { from, to } of files) {
  copyFileSync(from, to);
  console.log(`${from} -> ${to}`);
}
