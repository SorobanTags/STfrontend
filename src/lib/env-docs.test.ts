import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const readRepoFile = (relativePath: string) =>
  readFileSync(path.resolve(__dirname, '../../', relativePath), 'utf8');

/** Every `process.env.NAME` read in `src/`, excluding test files. */
const sourceEnvVars = () => {
  const names = new Set<string>();
  const srcDir = path.resolve(__dirname, '..');
  for (const file of readdirSync(srcDir, { recursive: true }) as string[]) {
    if (!/\.(ts|tsx|js|jsx)$/.test(file) || /\.test\.[jt]sx?$/.test(file)) continue;
    const source = readFileSync(path.join(srcDir, file), 'utf8');
    for (const match of source.matchAll(/process\.env\.([A-Z][A-Z0-9_]*)/g)) names.add(match[1]);
  }
  return [...names];
};

/** Variable names documented as the first cell of a table row in `docs/configuration.md`. */
const documentedVars = () =>
  new Set([...readRepoFile('docs/configuration.md').matchAll(/^\| `([A-Z][A-Z0-9_]*)` \|/gm)].map((m) => m[1]));

/** Variable names defined in `.env.example`. */
const exampleVars = () =>
  [...readRepoFile('.env.example').matchAll(/^([A-Z][A-Z0-9_]*)=/gm)].map((m) => m[1]);

describe('environment variable documentation', () => {
  it('documents every NEXT_PUBLIC_ variable read in src/', () => {
    const documented = documentedVars();
    const missing = sourceEnvVars().filter((name) => name.startsWith('NEXT_PUBLIC_') && !documented.has(name));
    expect(missing).toEqual([]);
  });

  it('documents every variable listed in .env.example', () => {
    const documented = documentedVars();
    const missing = exampleVars().filter((name) => !documented.has(name));
    expect(missing).toEqual([]);
  });
});
