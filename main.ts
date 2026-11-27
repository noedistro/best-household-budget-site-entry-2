// The Hearth Ledger — the hand-in. This program copies the site (app/) and
// its screenshots (screenshots/) from beside this file into the output
// directory and writes dossier.json there, the summary the judge reads, with
// the vendored make.fun library. It never removes the output directory
// itself: the grader mounts it, so it clears what is inside it instead and
// leaves the directory standing. Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Clear every entry inside the output directory, one by one, so a second
// run writes exactly what this run hands in — never the directory itself.
function clearContents(dir) {
  mkdirSync(dir, { recursive: true });
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

clearContents(out);
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files and directories in app/ or 16 MiB of
// app files).
const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(out, 'dossier.json'), dossier);

// Say what was handed in, so a run that looks quiet is not a run that did
// nothing: the directory, the app files, the screenshots and the dossier.
const appFiles = readdirSync(join(out, 'app')).length;
const shotFiles = readdirSync(join(out, 'screenshots')).length;
console.log(`handed in to ${out}: app/ (${appFiles} top-level entries), screenshots/ (${shotFiles} images), dossier.json (${dossier.length} bytes)`);
