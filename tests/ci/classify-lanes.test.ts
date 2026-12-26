import { describe, expect, it } from 'vitest';
// @ts-expect-error -- the classifier is plain ESM outside the type-checked src/ tree, so it has no types.
import { classifyLanes, runCli } from '../../scripts/ci/classify-lanes.mjs';

type Lanes = { docs: boolean; ui: boolean; mobile: boolean };
type ExecGit = (args: string[]) => string;

const classify = classifyLanes as (paths: string[]) => Lanes;
const cli = runCli as (options?: {
  env?: NodeJS.ProcessEnv;
  execGit?: ExecGit;
  write?: (chunk: string) => void;
}) => Lanes;

describe('classifyLanes', () => {
  const cases: Array<{
    name: string;
    paths: string[];
    expected: { docs: boolean; ui: boolean; mobile: boolean };
  }> = [
    {
      name: 'a markdown-only documentation diff is docs-only and skips both workspace lanes',
      paths: ['documents/specs/member-registrations-api.md', 'README.md'],
      expected: { docs: true, ui: false, mobile: false },
    },
    {
      name: 'root markdown and policy markdown are docs-only',
      paths: ['AGENTS.md', '.github/merge-policy.md', '.opencode/skills/mock-build/SKILL.md'],
      expected: { docs: true, ui: false, mobile: false },
    },
    {
      name: 'a ui path is not docs-only and requires the UI lane only',
      paths: ['ui/src/pages/Roster.tsx'],
      expected: { docs: false, ui: true, mobile: false },
    },
    {
      name: 'a mobile path is not docs-only and requires the mobile lane only',
      paths: ['mobile/src/features/give/GiveScreen.tsx'],
      expected: { docs: false, ui: false, mobile: true },
    },
    {
      name: 'mobile/package.json selects the mobile lane only',
      paths: ['mobile/package.json'],
      expected: { docs: false, ui: false, mobile: true },
    },
    {
      name: 'the mobile mock-claim catalogue selects the mobile lane without forcing UI lanes',
      paths: ['documents/mock-claims/mobile.json'],
      expected: { docs: false, ui: false, mobile: true },
    },
    {
      name: 'mobile mockups select the mobile lane without forcing UI lanes',
      paths: ['mockups/mobile/home-populated.png'],
      expected: { docs: false, ui: false, mobile: true },
    },
    {
      name: 'the USSD mock-claim catalogue keeps UI-lane behaviour',
      paths: ['documents/mock-claims/ussd.json'],
      expected: { docs: false, ui: true, mobile: false },
    },
    {
      name: 'the lockfile is a shared input requiring both lanes',
      paths: ['package-lock.json'],
      expected: { docs: false, ui: true, mobile: true },
    },
    {
      name: 'a root tsconfig and .nvmrc are shared inputs',
      paths: ['tsconfig.build.json', '.nvmrc'],
      expected: { docs: false, ui: true, mobile: true },
    },
    {
      name: 'openapi.json is a shared input requiring both lanes',
      paths: ['openapi.json'],
      expected: { docs: false, ui: true, mobile: true },
    },
    {
      name: 'a mixed docs-plus-ui diff is neither docs-only nor mobile',
      paths: ['documents/lessons.md', 'ui/src/main.tsx'],
      expected: { docs: false, ui: true, mobile: false },
    },
    {
      name: 'a mixed mobile-plus-ui diff requires both lanes',
      paths: ['mobile/src/features/give/GiveScreen.tsx', 'ui/src/main.tsx'],
      expected: { docs: false, ui: true, mobile: true },
    },
    {
      name: 'a server source path runs the full verify lane and skips both workspace lanes',
      paths: ['src/x.ts'],
      expected: { docs: false, ui: false, mobile: false },
    },
    {
      name: 'an unknown path falls back to the full run (both workspace lanes)',
      paths: ['mystery/file.bin'],
      expected: { docs: false, ui: true, mobile: true },
    },
    {
      name: 'an empty diff is a full run',
      paths: [],
      expected: { docs: false, ui: true, mobile: true },
    },
    {
      name: 'a workflow file is a shared input, not documentation',
      paths: ['.github/workflows/ci.yml'],
      expected: { docs: false, ui: true, mobile: true },
    },
    {
      name: 'a ui-local markdown file is a UI change, not documentation',
      paths: ['ui/e2e/baseline/README.md'],
      expected: { docs: false, ui: true, mobile: false },
    },
    {
      name: 'a desktop mock-claim catalogue is not docs-only and runs the UI lane',
      paths: ['documents/mock-claims/x.json'],
      expected: { docs: false, ui: true, mobile: false },
    },
    {
      name: 'a desktop mock-claim catalogue beside a ui path is still not docs-only',
      paths: ['documents/mock-claims/x.json', 'ui/src/app.tsx'],
      expected: { docs: false, ui: true, mobile: false },
    },
    {
      name: 'the mobile catalogue beside the USSD catalogue selects both lanes',
      paths: ['documents/mock-claims/mobile.json', 'documents/mock-claims/ussd.json'],
      expected: { docs: false, ui: true, mobile: true },
    },
    {
      name: 'process metadata under documents/agents is docs-only',
      paths: ['documents/agents/seats.json'],
      expected: { docs: true, ui: false, mobile: false },
    },
  ];

  it.each(cases)('$name', ({ paths, expected }) => {
    expect(classify(paths)).toEqual(expected);
  });
});

describe('runCli', () => {
  it('runs everything on a push event without consulting git', () => {
    const calls: string[][] = [];
    const output: string[] = [];

    const lanes = cli({
      env: { GITHUB_EVENT_NAME: 'push' },
      execGit: (args) => {
        calls.push(args);
        return '';
      },
      write: (chunk) => output.push(chunk),
    });

    expect(lanes).toEqual({ docs: false, ui: true, mobile: true });
    expect(calls).toEqual([]);
    expect(output.join('')).toBe('docs=false\nui=true\nmobile=true\n');
  });

  it('falls back to the full run when git cannot resolve the merge base', () => {
    const output: string[] = [];

    const lanes = cli({
      env: { GITHUB_EVENT_NAME: 'pull_request' },
      execGit: (args) => {
        throw new Error(`git ${args.join(' ')} failed`);
      },
      write: (chunk) => output.push(chunk),
    });

    expect(lanes).toEqual({ docs: false, ui: true, mobile: true });
    expect(output.join('')).toBe('docs=false\nui=true\nmobile=true\n');
  });

  it('diffs from the three-dot merge base and classifies the changed paths', () => {
    const calls: string[][] = [];
    const output: string[] = [];

    const lanes = cli({
      env: { GITHUB_EVENT_NAME: 'pull_request' },
      execGit: (args) => {
        calls.push(args);
        return args[0] === 'merge-base' ? 'base123\n' : 'documents/lessons.md\nREADME.md\n';
      },
      write: (chunk) => output.push(chunk),
    });

    expect(calls).toEqual([
      ['merge-base', 'origin/main', 'HEAD'],
      ['diff', '--name-only', 'base123...HEAD'],
    ]);
    expect(lanes).toEqual({ docs: true, ui: false, mobile: false });
    expect(output.join('')).toBe('docs=true\nui=false\nmobile=false\n');
  });

  it('selects only the mobile lane for a mobile catalogue change', () => {
    const output: string[] = [];

    const lanes = cli({
      env: { GITHUB_EVENT_NAME: 'pull_request' },
      execGit: (args) => {
        return args[0] === 'merge-base' ? 'base123\n' : 'documents/mock-claims/mobile.json\n';
      },
      write: (chunk) => output.push(chunk),
    });

    expect(lanes).toEqual({ docs: false, ui: false, mobile: true });
    expect(output.join('')).toBe('docs=false\nui=false\nmobile=true\n');
  });
});
