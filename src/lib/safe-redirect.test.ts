import { describe, expect, it } from 'vitest';
import { safeRedirectPath } from './safe-redirect';

describe('safeRedirectPath (#199)', () => {
  it('keeps same-site paths, including query and hash', () => {
    expect(safeRedirectPath('/dashboard/my-courses')).toBe('/dashboard/my-courses');
    expect(safeRedirectPath('/gift/claim/abc?x=1#top')).toBe('/gift/claim/abc?x=1#top');
  });

  it.each([
    'https://evil.example/phish',
    '//evil.example',
    '/\\evil.example',
    '/\\\\evil.example',
    'javascript:alert(1)',
    ' https://evil.example',
    '/\tjavascript:alert(1)',
    'dashboard',
  ])('falls back for %p', (target) => {
    expect(safeRedirectPath(target)).toBe('/dashboard');
  });

  it('uses the fallback when there is no target', () => {
    expect(safeRedirectPath(null)).toBe('/dashboard');
    expect(safeRedirectPath('', '/courses')).toBe('/courses');
  });
});
