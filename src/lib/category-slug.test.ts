import { describe, expect, it } from 'vitest';
import { categorySlug, resolveCategoryName } from './category-meta';

describe('category slugs (#202)', () => {
  it('builds URL-safe slugs for any category name', () => {
    expect(categorySlug('Makeup Artistry')).toBe('makeup-artistry');
    expect(categorySlug('UI/UX Design')).toBe('ui-ux-design');
    expect(categorySlug('3D Printing & Modelling')).toBe('3d-printing-modelling');
    expect(categorySlug('Pâtisserie')).toBe('patisserie');
  });

  it('resolves the real API category name instead of title-casing the slug', () => {
    const categories = [{ name: 'IT Support' }, { name: 'UI/UX Design' }];
    expect(resolveCategoryName('it-support', categories)).toBe('IT Support');
    expect(resolveCategoryName('ui-ux-design', categories)).toBe('UI/UX Design');
  });

  it('falls back to the known metadata when the API list is unavailable', () => {
    expect(resolveCategoryName('tailoring', [])).toBe('Tailoring');
  });
});
