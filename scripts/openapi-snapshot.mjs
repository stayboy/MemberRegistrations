#!/usr/bin/env node
/**
 * Regenerate the committed `openapi.json` from the contract Zod owns
 * (AGENTS.md §11), so the snapshot has a generator and a change to a schema is a
 * change someone can reproduce rather than a hand edit.
 *
 * It builds the document through `buildOpenApiDocument()` - the same call
 * `src/create-app.ts` serves at `/openapi.json` - and formats it with the repo's
 * Prettier config, so `format:check` and the drift test
 * (`tests/api/openapi-snapshot.test.ts`) both stay green. The document's own key
 * order is fixed by the source literal, which makes the bytes deterministic.
 *
 * Usage, from the repository root:
 *
 *     npx tsx scripts/openapi-snapshot.mjs          # write openapi.json
 *     npx tsx scripts/openapi-snapshot.mjs --check  # fail if it is stale
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import prettier from 'prettier';
import { buildOpenApiDocument } from '../src/openapi.js';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const target = resolve(repoRoot, 'openapi.json');
const check = process.argv.includes('--check');

const config = (await prettier.resolveConfig(target)) ?? {};
const document = JSON.stringify(buildOpenApiDocument(), null, 2) + '\n';
const formatted = await prettier.format(document, { ...config, parser: 'json' });

const current = readFileSync(target, 'utf8');
if (formatted === current) {
  console.log('openapi.json is up to date');
} else if (check) {
  console.error('openapi.json is stale: run `npx tsx scripts/openapi-snapshot.mjs`');
  process.exitCode = 1;
} else {
  writeFileSync(target, formatted);
  console.log('openapi.json written');
}
