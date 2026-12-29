// Snippets that write files must not leave them in the project, nor see the files of another snippet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../scripts/verify-snippets.mjs', import.meta.url));

test('each snippet runs in its own throwaway folder', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'episodes-'));
  const cwd = mkdtempSync(path.join(tmpdir(), 'project-'));
  writeFileSync(path.join(dir, 'demo.json'), JSON.stringify({
    id: 'demo', title: 'Demo', format: '169', durationSeconds: 120, hook: 'Hook.',
    chapters: [
      { id: 'a', title: 'A', start: 0, narration: 'A.', steps: [
        { id: 'write', code: 'open("left.txt", "w").write("x")\nprint("ok")', expect: { stdout: 'ok' } },
        { id: 'read', code: 'open("left.txt")', expect: { error: 'FileNotFoundError' } },
      ] },
      { id: 'b', title: 'B', start: 50, narration: 'B.' },
      { id: 'c', title: 'C', start: 100, narration: 'C.' },
    ],
  }));
  const result = spawnSync(process.execPath, [script, dir], { cwd, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.equal(existsSync(path.join(cwd, 'left.txt')), false);
});
