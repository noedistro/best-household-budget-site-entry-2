// The Hearth Ledger — gate tests (TDD: written before the implementation).
// Mirrors the sealed scorer's limits in RULES.txt: app/ size, references,
// screenshots, dossier, and the hosting CSP. Pure Node, no dependencies.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  existsSync, readdirSync, readFileSync, statSync, lstatSync,
} from 'node:fs';
import { join, extname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const here = fileURLToPath(new URL('.', import.meta.url));
const repo = join(here, '..');
const appDir = join(repo, 'app');
const shotsDir = join(repo, 'screenshots');

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = lstatSync(p);
    out.push(p);
    if (st.isDirectory()) walk(p, out);
  }
  return out;
}

function imageSize(file) {
  const buf = readFileSync(file);
  if (buf[0] === 0x89 && buf[1] === 0x50) { // PNG
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) { // JPEG: find a SOF marker
    let off = 2;
    while (off < buf.length - 9) {
      if (buf[off] !== 0xff) { off += 1; continue; }
      const marker = buf[off + 1];
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { height: buf.readUInt16BE(off + 5), width: buf.readUInt16BE(off + 7) };
      }
      off += 2 + buf.readUInt16BE(off + 2);
    }
  }
  throw new Error(`cannot read dimensions of ${file}`);
}

test('app/ is within the gate size limits', () => {
  const entries = walk(appDir);
  assert.ok(entries.length <= 993, `app/ has ${entries.length} entries (max 993)`);
  const bytes = entries.filter((p) => statSync(p).isFile())
    .reduce((a, p) => a + statSync(p).size, 0);
  assert.ok(bytes <= 16 * 1024 * 1024, `app/ is ${bytes} bytes (max 16 MiB)`);
  const index = statSync(join(appDir, 'index.html'));
  assert.ok(index.size <= 1024 * 1024, `index.html is ${index.size} bytes (max 1 MiB)`);
  for (const p of entries) {
    assert.ok(Buffer.byteLength(relative(appDir, p), 'utf8') <= 1000, `path too long: ${p}`);
    assert.ok(!lstatSync(p).isSymbolicLink(), `symlink in app/: ${p}`);
  }
});

test('screenshots: 3 or 4, each within size and dimension limits', () => {
  const shots = readdirSync(shotsDir)
    .filter((n) => !n.startsWith('.'))
    .sort();
  assert.ok(shots.length >= 3 && shots.length <= 4, `expected 3-4 screenshots, got ${shots.length}`);
  for (const name of shots) {
    assert.match(name, /^[A-Za-z0-9._-]{1,128}$/, `bad screenshot name ${name}`);
    assert.ok(!name.startsWith('.') && !name.startsWith('-'), `bad screenshot name ${name}`);
    const file = join(shotsDir, name);
    const size = statSync(file).size;
    assert.ok(size <= 256 * 1024, `${name} is ${size} bytes (max 256 KiB)`);
    const { width, height } = imageSize(file);
    const long = Math.max(width, height);
    const short = Math.min(width, height);
    assert.ok(long <= 1280, `${name} long side ${long} (max 1280)`);
    assert.ok(short >= 360, `${name} short side ${short} (min 360)`);
  }
});

test('no network references anywhere in app/', () => {
  const files = walk(appDir).filter((p) => statSync(p).isFile());
  const forbidden = [/https?:\/\//, /wss?:\/\//, /["'(]--[a-z0-9.-]+/i, /src\s*=\s*["']\/\//i];
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    for (const re of forbidden) {
      assert.ok(!re.test(text), `${relative(repo, file)} contains a network reference matching ${re}`);
    }
  }
});

test('every script and stylesheet reference names a file inside app/', () => {
  const html = readFileSync(join(appDir, 'index.html'), 'utf8');
  // Only the references that load a file: a fragment link (#/...) names a
  // page of the site, not a file, so it is skipped (the sealed gate reads
  // script/link/img tags, not anchors).
  const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1])
    .filter((ref) => !ref.startsWith('#'));
  assert.ok(refs.length > 0, 'index.html must reference its files');
  for (const ref of refs) {
    assert.ok(!ref.startsWith('http') && !ref.startsWith('//'), `external ref ${ref}`);
    assert.ok(!ref.startsWith('data:'), `data: ref ${ref} is not allowed for scripts/styles`);
    const target = join(appDir, ref);
    assert.ok(existsSync(target), `reference ${ref} names no file in app/`);
  }
});

test('main.ts never removes the output directory itself', () => {
  const src = readFileSync(join(repo, 'main.ts'), 'utf8');
  // The forbidden pattern: rmSync(out) / rmSync(outDir) with recursive on the
  // output dir itself. Clearing CONTENTS (rmSync of entries inside it) is fine.
  assert.ok(!/rmSync\(\s*(out|outDir|output)\b/.test(src),
    'main.ts must not rmSync the output directory itself');
  assert.ok(/readdirSync/.test(src) || /clearContents/.test(src),
    'main.ts should clear the output contents entry by entry');
  assert.ok(src.includes('MAKEFUN_OUTPUT_DIR'), 'main.ts must honour MAKEFUN_OUTPUT_DIR');
  assert.ok(src.includes('buildDossier'), 'main.ts must write dossier.json via buildDossier');
  assert.ok(src.includes('vendor/makefun-frontend'), 'main.ts must use the vendored library');
});

test('no eval, new Function, service worker or cookie anywhere in app/ or main.ts', () => {
  const files = walk(appDir).filter((p) => statSync(p).isFile());
  files.push(join(repo, 'main.ts'));
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    assert.ok(!/\beval\s*\(/.test(text), `${relative(repo, file)} uses eval`);
    assert.ok(!/new\s+Function\s*\(/.test(text), `${relative(repo, file)} uses new Function`);
    assert.ok(!/serviceWorker/.test(text), `${relative(repo, file)} mentions service workers`);
    assert.ok(!/document\.cookie/.test(text), `${relative(repo, file)} writes document.cookie`);
  }
});

test('the dossier Totals first load lists neither planner.js nor trends.js', () => {
  // The dossier is built by main.ts; run it into a temp dir and read it.
  const out = join(repo, '.tmp-gate-out');
  execSync(`mkdir -p ${out} && MAKEFUN_OUTPUT_DIR=${out} node main.ts`, { cwd: repo });
  const dossier = JSON.parse(readFileSync(join(out, 'dossier.json'), 'utf8'));
  assert.ok(dossier, 'dossier.json must exist after main.ts runs');
  const dossierText = readFileSync(join(out, 'dossier.json'), 'utf8');
  assert.ok(dossierText.length <= 1.5 * 1024 * 1024, 'dossier.json over 1.5 MiB');
  const totals = dossierText.split('\n').find((l) => l.startsWith('Totals:') || l.includes('Totals'));
  assert.ok(totals, 'dossier must have a Totals line');
  assert.ok(!/planner\.js/.test(totals.split('Loaded later')[0]),
    'planner.js must not be in the first load');
  assert.ok(!/trends\.js/.test(totals.split('Loaded later')[0]),
    'trends.js must not be in the first load');
});

test('the whole output fits the platform caps', () => {
  const out = join(repo, '.tmp-gate-out');
  if (!existsSync(out)) return; // built by the previous test; skip if absent
  const entries = walk(out);
  assert.ok(entries.length <= 1000, `output has ${entries.length} entries (max 1000)`);
  const bytes = entries.filter((p) => statSync(p).isFile())
    .reduce((a, p) => a + statSync(p).size, 0);
  assert.ok(bytes <= 64 * 1024 * 1024, `output is ${bytes} bytes (max 64 MiB)`);
});
