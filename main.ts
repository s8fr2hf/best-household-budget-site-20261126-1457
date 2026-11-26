// Hand-in for best-household-budget-site-20261126-1457 (Node 22, stdlib only).
// The site is plain static files under app/ (index.html, CSS and ES modules, no
// build step, nothing loaded over the network), with 3-4 screenshots of it
// running under screenshots/. This program copies both into /output and writes
// /output/dossier.json with the vendored make.fun library, so the judge reads
// the site's screenshots, its first-load files and its source. The vendored
// library at vendor/makefun-frontend.ts is the kit's copy, left unchanged:
// the scorer rebuilds the dossier with its own copy and compares byte for byte.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail loudly rather than handing in an empty site if app/ is missing.
if (!existsSync(join(here, 'app', 'index.html'))) {
  throw new Error(`app/index.html not found beside ${here}main.ts — nothing to hand in`);
}

// Start from a clean output directory so a second run writes exactly the
// same bytes as the first (the program runs twice and both runs must match).
// NEVER remove /output itself: in the grader it is a pre-created directory
// whose parent (/) is read-only for uid 65534, so deleting it throws and
// the program exits 1. Instead create it if missing and delete only its
// contents, which we own.
mkdirSync(out, { recursive: true });
for (const child of readdirSync(out)) {
  rmSync(join(out, child), { recursive: true, force: true });
}
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps (from the kit's reference/gate.json): only
// text_max_bytes shapes the dossier's bytes; the other caps refuse an entry
// the scorer would refuse anyway (more than 4 screenshots or one over
// 256 KiB; more than 993 files and directories in app/ or 16 MiB of app
// files, which count beside /output's own 1000-entry cap alongside
// screenshots/ and dossier.json).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);
