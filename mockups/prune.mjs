#!/usr/bin/env node
// prune — discard stale mock images without losing the record of what they were.
//
// Mocks are tracked review artifacts (`mockups/` is no longer git-ignored, AGENTS.md §14;
// checked in to origin 2026-12-23), and they accumulate: every refresh archives the image
// it replaced. The durable record is the claim catalogue (`documents/mock-claims/
// <set>.json`, path + sha256) plus each set's `history.json`, which keeps the
// version, date, hash and one-line change for every image ever captured. The PNG
// itself is disposable, because the HTML source next to it regenerates it.
//
// Usage
//   node mockups/prune.mjs                 report what is stale, delete nothing
//   node mockups/prune.mjs --archive       delete archived (superseded) images
//   node mockups/prune.mjs --orphans       delete PNGs no state or history names
//   node mockups/prune.mjs --archive --orphans
//   node mockups/prune.mjs --set v2-shell  limit to one set
//
// It never touches a live mock: a PNG named by a state in history.json is kept,
// with or without a flag.

import { existsSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const only = args.includes('--set') ? args[args.indexOf('--set') + 1] : null;
const purgeArchive = args.includes('--archive');
const purgeOrphans = args.includes('--orphans');

const rel = (p) => relative(join(here, '..'), p).replaceAll('\\', '/');
const sets = readdirSync(here, { withFileTypes: true })
  .filter((e) => e.isDirectory() && !e.name.startsWith('_'))
  .map((e) => e.name)
  .filter((name) => only === null || name === only);

let removed = 0;
let kept = 0;

for (const set of sets) {
  const historyPath = join(here, set, 'history.json');
  const live = new Set();

  if (existsSync(historyPath)) {
    const history = JSON.parse(readFileSync(historyPath, 'utf8'));
    for (const entry of Object.values(history.states ?? {})) {
      if (entry?.live) live.add(join(here, '..', entry.live));
    }
  }

  // 1. Orphans: a PNG in the set that no history state names.
  for (const file of readdirSync(join(here, set))) {
    if (!file.endsWith('.png')) continue;
    const full = join(here, set, file);
    if (live.has(full)) {
      kept += 1;
      continue;
    }
    console.log(`orphan  ${rel(full)}`);
    if (purgeOrphans) {
      rmSync(full);
      removed += 1;
    }
  }

  // 2. Archive: superseded images. Their hash and change stay in history.json.
  const archiveDir = join(here, '_archive', set);
  if (existsSync(archiveDir)) {
    for (const file of readdirSync(archiveDir)) {
      if (!file.endsWith('.png')) continue;
      const full = join(archiveDir, file);
      const age = Math.round((Date.now() - statSync(full).mtimeMs) / 86_400_000);
      console.log(`archived ${rel(full)}  (${age}d old)`);
      if (purgeArchive) {
        rmSync(full);
        removed += 1;
      }
    }
  }
}

console.log(
  `\n${purgeArchive || purgeOrphans ? 'removed' : 'would remove'}: ${removed || (purgeArchive || purgeOrphans ? 0 : 'see above')} · live kept: ${kept}`,
);
if (!purgeArchive && !purgeOrphans) {
  console.log('nothing deleted — pass --archive and/or --orphans to act');
}
