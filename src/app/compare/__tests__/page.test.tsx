import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import ComparePage from '../page';
import { useCompareStore } from '@/lib/hooks/use-compare-store';
import type { Course } from '@/types';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

const course = {
  id: 'course-1',
  title: 'Tailoring Basics',
  category: 'Tailoring',
  price: 10,
  rating: 4.5,
  reviewCount: 3,
  totalDuration: 3600,
} as unknown as Course;

describe('ComparePage hydration', () => {
  beforeEach(() => {
    push.mockClear();
    useCompareStore.setState({ courses: [] });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('does not redirect before the saved comparison list has been restored', () => {
    vi.spyOn(useCompareStore.persist, 'hasHydrated').mockReturnValue(false);

    render(<ComparePage />);

    expect(push).not.toHaveBeenCalled();
  });

  it('redirects to /courses once hydrated with nothing to compare', () => {
    vi.spyOn(useCompareStore.persist, 'hasHydrated').mockReturnValue(true);

    render(<ComparePage />);

    expect(push).toHaveBeenCalledWith('/courses');
  });

  it('renders the saved courses once hydrated', () => {
    vi.spyOn(useCompareStore.persist, 'hasHydrated').mockReturnValue(true);
    useCompareStore.setState({ courses: [course] });

    render(<ComparePage />);

    expect(push).not.toHaveBeenCalled();
    expect(screen.getByText('Compare Courses')).toBeInTheDocument();
    expect(screen.getByText('Tailoring Basics')).toBeInTheDocument();
  });
});
