import { describe, expect, it } from 'vitest';
// @ts-expect-error -- the classifier is plain ESM outside the type-checked src/ tree, so it has no types.
import { classifyLanes } from '../../scripts/ci/classify-lanes.mjs';

const classify = classifyLanes as (paths: string[]) => { docs: boolean; ui: boolean };

describe('classifyLanes', () => {
  const cases: Array<{ name: string; paths: string[]; expected: { docs: boolean; ui: boolean } }> =
    [
      {
        name: 'a markdown-only documentation diff is docs-only and skips the UI lanes',
        paths: ['documents/specs/member-registrations-api.md', 'README.md'],
        expected: { docs: true, ui: false },
      },
      {
        name: 'root markdown and policy markdown are docs-only',
        paths: ['AGENTS.md', '.github/merge-policy.md', '.opencode/skills/mock-build/SKILL.md'],
        expected: { docs: true, ui: false },
      },
      {
        name: 'a ui path is not docs-only and requires the UI lanes',
        paths: ['ui/src/pages/Roster.tsx'],
        expected: { docs: false, ui: true },
      },
      {
        name: 'the lockfile is a shared input requiring the UI lanes',
        paths: ['package-lock.json'],
        expected: { docs: false, ui: true },
      },
      {
        name: 'a root tsconfig and .nvmrc are shared inputs',
        paths: ['tsconfig.build.json', '.nvmrc'],
        expected: { docs: false, ui: true },
      },
      {
        name: 'a mixed docs-plus-ui diff is neither docs-only nor UI-free',
        paths: ['documents/lessons.md', 'ui/src/main.tsx'],
        expected: { docs: false, ui: true },
      },
      {
        name: 'an unknown path runs the full verify lane and skips the UI lanes',
        paths: ['src/x.ts'],
        expected: { docs: false, ui: false },
      },
      {
        name: 'an empty diff is a full run',
        paths: [],
        expected: { docs: false, ui: true },
      },
      {
        name: 'a workflow file is a shared input, not documentation',
        paths: ['.github/workflows/ci.yml'],
        expected: { docs: false, ui: true },
      },
      {
        name: 'a ui-local markdown file is a UI change, not documentation',
        paths: ['ui/e2e/baseline/README.md'],
        expected: { docs: false, ui: true },
      },
      {
        name: 'a mock-claim catalogue is not docs-only',
        paths: ['documents/mock-claims/x.json'],
        expected: { docs: false, ui: false },
      },
      {
        name: 'process metadata under documents/agents is docs-only',
        paths: ['documents/agents/seats.json'],
        expected: { docs: true, ui: false },
      },
    ];

  it.each(cases)('$name', ({ paths, expected }) => {
    expect(classify(paths)).toEqual(expected);
  });
});
