import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import SearchPageClient from '../SearchPageClient';
import { useSearchStore, DEFAULT_PRICE_RANGE } from '@/lib/hooks/use-search-store';

const { mockReplace, mockRouter } = vi.hoisted(() => {
  const mockReplace = vi.fn();
  return {
    mockReplace,
    mockRouter: {
      replace: mockReplace,
      push: vi.fn(),
      prefetch: vi.fn(),
      back: vi.fn(),
      forward: vi.fn(),
      refresh: vi.fn(),
    },
  };
});

let mockParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => mockRouter,
  useSearchParams: () => mockParams,
}));

vi.mock('@/components/courses/CourseCard', () => ({
  CourseCard: ({ course }: { course: { id: string; title: string } }) =>
    React.createElement('div', { 'data-testid': `course-${course.id}` }, course.title),
}));

vi.mock('@/components/search/SearchBar', () => ({
  SearchBar: () => React.createElement('div', { 'data-testid': 'search-bar' }),
}));

function resetStore() {
  localStorage.clear();
  useSearchStore.setState({
    query: '',
    sortBy: 'relevance',
    selectedCategories: [],
    selectedLevels: [],
    selectedDurations: [],
    priceRange: DEFAULT_PRICE_RANGE,
    minRating: 0,
    recentSearches: [],
    savedSearches: [],
  });
}

describe('SearchPageClient URL state', () => {
  beforeEach(() => {
    mockParams = new URLSearchParams();
    mockReplace.mockClear();
    resetStore();
  });

  it('hydrates the store and results from URL parameters', async () => {
    mockParams = new URLSearchParams(
      'q=baking&duration=medium&level=Beginner&sort=rating',
    );

    render(<SearchPageClient />);

    await waitFor(() => {
      expect(useSearchStore.getState().query).toBe('baking');
      expect(useSearchStore.getState().selectedDurations).toEqual(['medium']);
      expect(useSearchStore.getState().selectedLevels).toEqual(['Beginner']);
      expect(useSearchStore.getState().sortBy).toBe('rating');
    });

    await waitFor(
      () => {
        expect(screen.getByText(/1 course found/i)).toBeInTheDocument();
      },
      { timeout: 2000 },
    );
    expect(screen.getByTestId('course-course-2')).toHaveTextContent(
      'Artisan Baking: From Basics to Pastries',
    );
  });

  it('lets a URL-provided category be removed without being re-added', async () => {
    mockParams = new URLSearchParams('category=Photography');

    render(<SearchPageClient />);

    await waitFor(() => {
      expect(useSearchStore.getState().selectedCategories).toEqual(['Photography']);
    });
    await waitFor(
      () => {
        expect(screen.getByText(/1 course found/i)).toBeInTheDocument();
      },
      { timeout: 2000 },
    );

    fireEvent.click(screen.getByRole('checkbox', { name: /Photography/i }));

    expect(useSearchStore.getState().selectedCategories).toEqual([]);
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/search', { scroll: false });
    });
    expect(useSearchStore.getState().selectedCategories).toEqual([]);
  });

  it('writes filter changes back to the URL', async () => {
    mockParams = new URLSearchParams('q=baking');

    render(<SearchPageClient />);

    await waitFor(
      () => {
        expect(screen.getByText(/1 course found/i)).toBeInTheDocument();
      },
      { timeout: 2000 },
    );

    fireEvent.click(screen.getByRole('checkbox', { name: /3–7 hours/i }));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/search?q=baking&duration=medium', {
        scroll: false,
      });
    });
  });

  it('normalizes invalid URL parameters back to the canonical URL', async () => {
    mockParams = new URLSearchParams(
      'duration=forever&sort=random&page=-2&rating=9&minPrice=abc',
    );

    render(<SearchPageClient />);

    await waitFor(
      () => {
        expect(screen.getByText(/5 courses found/i)).toBeInTheDocument();
      },
      { timeout: 2000 },
    );

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/search', { scroll: false });
    });
  });
});
