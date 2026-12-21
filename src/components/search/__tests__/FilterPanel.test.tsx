import React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { FilterPanel } from '../FilterPanel';
import { useSearchStore, DEFAULT_PRICE_RANGE } from '@/lib/hooks/use-search-store';
import type { Course } from '@/types';

const courses = [
  { id: 'short', category: 'Tailoring', level: 'Beginner', totalDuration: 6000 },
  { id: 'medium-1', category: 'Baking', level: 'Beginner', totalDuration: 18000 },
  { id: 'medium-2', category: 'Baking', level: 'Intermediate', totalDuration: 12600 },
  { id: 'long-1', category: 'Photography', level: 'Intermediate', totalDuration: 43200 },
  { id: 'long-2', category: 'Photography', level: 'Advanced', totalDuration: 28800 },
] as unknown as Course[];

describe('FilterPanel duration counts', () => {
  beforeEach(() => {
    localStorage.clear();
    useSearchStore.setState({
      sortBy: 'relevance',
      selectedCategories: [],
      selectedLevels: [],
      selectedDurations: [],
      priceRange: DEFAULT_PRICE_RANGE,
      minRating: 0,
    });
  });

  it('buckets Course.totalDuration seconds using the shared 3h/7h thresholds', () => {
    render(<FilterPanel courses={courses} />);

    expect(screen.getByText('Under 3 hours').closest('label')).toHaveTextContent('1');
    expect(screen.getByText('3–7 hours').closest('label')).toHaveTextContent('2');
    expect(screen.getByText('7+ hours').closest('label')).toHaveTextContent('2');
  });

  it('toggles the corresponding duration bucket in the store', () => {
    render(<FilterPanel courses={courses} />);

    fireEvent.click(screen.getByRole('checkbox', { name: /3–7 hours/i }));

    expect(useSearchStore.getState().selectedDurations).toEqual(['medium']);
  });
});
