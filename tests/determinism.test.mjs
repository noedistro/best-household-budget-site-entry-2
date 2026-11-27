// The Hearth Ledger — determinism test (TDD: written before the implementation).
// The grader runs main.ts twice; both runs must write identical bytes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const here = fileURLToPath(new URL('.', import.meta.url));
const repo = join(here, '..');

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    out.push(p);
    if (statSync(p).isDirectory()) walk(p, out);
  }
  return out;
}

test('main.ts run twice writes byte-identical output', () => {
  const outA = join(repo, '.tmp-det-a');
  const outB = join(repo, '.tmp-det-b');
  for (const dir of [outA, outB]) {
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    execSync(`MAKEFUN_OUTPUT_DIR=${dir} node main.ts`, { cwd: repo, stdio: 'pipe' });
  }
  const filesA = walk(outA).filter((p) => statSync(p).isFile())
    .map((p) => p.slice(outA.length)).sort();
  const filesB = walk(outB).filter((p) => statSync(p).isFile())
    .map((p) => p.slice(outB.length)).sort();
  assert.deepEqual(filesA, filesB, 'the two runs must write the same file list');
  for (const rel of filesA) {
    const a = readFileSync(join(outA, rel));
    const b = readFileSync(join(outB, rel));
    assert.ok(a.equals(b), `file differs between runs: ${rel}`);
  }
  assert.ok(existsSync(join(outA, 'dossier.json')), 'dossier.json must exist');
  // Clean up the temp outputs so they never land in the repo.
  rmSync(outA, { recursive: true, force: true });
  rmSync(outB, { recursive: true, force: true });
});
