import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';

const getCategoriesForSitemap = vi.fn();

vi.mock('@/lib/api/server', () => ({
  getCategoriesForSitemap: () => getCategoriesForSitemap(),
}));

import CategoriesPage, { metadata } from '../page';

describe('/categories landing page', () => {
  beforeEach(() => {
    getCategoriesForSitemap.mockReset();
  });

  it('renders a card per API category linking to its category page, with course counts', async () => {
    getCategoriesForSitemap.mockResolvedValue([
      { name: 'Tailoring', count: 12 },
      { name: 'Makeup Artistry', count: 1 },
    ]);

    render(await CategoriesPage());

    expect(screen.getByRole('heading', { level: 1, name: 'Course categories' })).toBeInTheDocument();

    const tailoring = screen.getByRole('link', { name: /Tailoring/ });
    expect(tailoring).toHaveAttribute('href', '/categories/tailoring');
    expect(within(tailoring).getByText('12 courses')).toBeInTheDocument();

    const makeup = screen.getByRole('link', { name: /Makeup Artistry/ });
    expect(makeup).toHaveAttribute('href', '/categories/makeup-artistry');
    expect(within(makeup).getByText('1 course')).toBeInTheDocument();
  });

  it('falls back to the known categories without counts when the API returns nothing', async () => {
    getCategoriesForSitemap.mockResolvedValue([]);

    render(await CategoriesPage());

    expect(screen.getByRole('link', { name: /Baking/ })).toHaveAttribute('href', '/categories/baking');
    expect(screen.queryByText(/^\d+ courses?$/)).not.toBeInTheDocument();
  });

  it('declares a canonical /categories and a descriptive title', () => {
    expect(metadata.title).toBe('Course Categories');
    expect(metadata.alternates?.canonical).toMatch(/\/categories$/);
  });
});
