import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const readRepoFile = (relativePath: string) =>
  readFileSync(path.resolve(__dirname, '../../', relativePath), 'utf8');

const guide = readRepoFile('design-system-tokens.md');
const tokensCss = readRepoFile('src/styles/tokens.css');

/** Custom properties declared in `tokens.css` (e.g. `--color-bg-page`). */
const declaredTokens = new Set([...tokensCss.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]));

/** Class names defined as selectors in `tokens.css` (e.g. `ds-btn`, `type-h1`). */
const declaredClasses = new Set([...tokensCss.matchAll(/\.([a-z][a-z0-9-]*)/g)].map((m) => m[1]));

describe('design system usage guide', () => {
  it('only references custom properties that exist in tokens.css', () => {
    const referenced = [...guide.matchAll(/var\((--[a-z0-9-]+)\)/g)].map((m) => m[1]);
    expect(referenced.length).toBeGreaterThan(0);
    const missing = [...new Set(referenced)].filter((name) => !declaredTokens.has(name));
    expect(missing).toEqual([]);
  });

  it('only uses ds-* and type-* classes that exist in tokens.css', () => {
    const used = [...guide.matchAll(/className="([^"]+)"/g)]
      .flatMap((m) => m[1].split(/\s+/))
      .filter((name) => /^(ds|type)-/.test(name));
    expect(used.length).toBeGreaterThan(0);
    const missing = [...new Set(used)].filter((name) => !declaredClasses.has(name));
    expect(missing).toEqual([]);
  });
});
